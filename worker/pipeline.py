import os, sys, json, time, asyncio, requests
from google import genai
from pydantic import BaseModel
import edge_tts
from gtts import gTTS
from faster_whisper import WhisperModel

PROJECT_ID = sys.argv[1]
TOPIC = sys.argv[2]
VOICE_ID = sys.argv[3] if len(sys.argv) > 3 else "en-US-AndrewNeural"
ASPECT_RATIO = sys.argv[4] if len(sys.argv) > 4 else "16:9"
FPS = 60

def notify_webhook(status: str, progress: int, video_url: str = None, error_msg: str = None):
    webhook_url = os.environ.get("WEBHOOK_URL", "").strip()
    webhook_secret = os.environ.get("WEBHOOK_SECRET", "").strip()
    if not webhook_url:
        print(f"[Webhook skipped - WEBHOOK_URL not set] {status} ({progress}%)")
        return
    try:
        res = requests.post(
            webhook_url,
            headers={"x-webhook-secret": webhook_secret},
            json={
                "projectId": PROJECT_ID,
                "status": status,
                "progress": progress,
                "videoUrl": video_url,
                "errorMessage": error_msg,
            },
            timeout=15,
        )
        print(f"[Webhook {status} {progress}%] HTTP {res.status_code}")
    except Exception as wh_err:
        print(f"[Webhook warning] {wh_err}")

class Beat(BaseModel):
    id: str
    chapter_title: str
    meter_score: int
    visual_type: str  # "TITLE_SLAM", "TERMINAL_LOG", "QUIZ_CARD", "STICKY_CHECKLIST"
    headline: str
    narration: str
    bullets: list[str]

class VideoPlan(BaseModel):
    meter_label: str
    meter_max: int
    aspect_ratio: str
    beats: list[Beat]

def generate_script_with_retry(client: genai.Client, prompt: str) -> dict:
    models_to_try = [
        ("gemini-3.8-flash", 3),
        ("gemini-3.5-flash-lite", 3),
        ("gemini-3-flash-preview", 2),
    ]
    last_err = None
    for model_name, max_attempts in models_to_try:
        for attempt in range(max_attempts):
            try:
                print(f"[Gemini] Trying {model_name} (attempt {attempt + 1}/{max_attempts})...")
                res = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                    config={"response_mime_type": "application/json", "response_schema": VideoPlan},
                )
                return json.loads(res.text)
            except Exception as e:
                last_err = e
                err_str = str(e)
                print(f"[Gemini warning] {model_name} failed: {err_str}")
                # Retry on transient 503/429 overload errors; skip immediately on 404
                if "404" in err_str or "NOT_FOUND" in err_str:
                    break
                time.sleep(8 * (attempt + 1))
    raise RuntimeError(f"All Gemini models unavailable after retries: {last_err}")

async def synthesize_audio(text: str, voice_id: str, out_path: str):
    clean_text = (text or "Let us examine this step.").strip()
    for attempt in range(3):
        try:
            comm = edge_tts.Communicate(clean_text, voice_id, rate="+8%")
            await comm.save(out_path)
            if os.path.exists(out_path) and os.path.getsize(out_path) > 0:
                return
        except Exception as e:
            print(f"[edge-tts attempt {attempt + 1} failed]: {e}")
            await asyncio.sleep(2)
    print("[Falling back to gTTS for reliable audio synthesis]")
    gTTS(text=clean_text, lang="en").save(out_path)

async def run():
    try:
        notify_webhook("GENERATING_SCRIPT", 20)
        client = genai.Client(api_key=os.environ["GEMINI_API_KEY"].strip())
        prompt = f"""Create a 5-beat tech explainer video script about: {TOPIC}.
        Keep each narration 12-22 words. Alternate visual_type across TITLE_SLAM, TERMINAL_LOG, QUIZ_CARD, and STICKY_CHECKLIST.
        Include 3 concise bullets or code lines per beat."""

        plan = generate_script_with_retry(client, prompt)
        plan["aspect_ratio"] = ASPECT_RATIO

        notify_webhook("SYNTHESIZING_AUDIO", 45)
        whisper = WhisperModel("tiny.en", device="cpu", compute_type="int8")
        audio_dir = "worker/video-engine/public/audio"
        os.makedirs(audio_dir, exist_ok=True)

        for idx, beat in enumerate(plan["beats"]):
            mp3_path = f"{audio_dir}/beat_{idx}.mp3"
            await synthesize_audio(beat["narration"], VOICE_ID, mp3_path)

            segments, _ = whisper.transcribe(mp3_path, word_timestamps=True)
            words = [
                {"word": w.word.strip(), "startFrame": int(round(w.start * FPS)), "endFrame": int(round(w.end * FPS))}
                for seg in segments for w in seg.words
            ]
            last_frame = words[-1]["endFrame"] if words else 180
            beat["audioFile"] = f"audio/beat_{idx}.mp3"
            beat["durationInFrames"] = last_frame + 30
            beat["words"] = words

        with open("worker/video-engine/src/manifest.json", "w") as f:
            json.dump(plan, f, indent=2)

        notify_webhook("RENDERING_VIDEO", 70)
    except Exception as e:
        notify_webhook("FAILED", 0, error_msg=str(e))
        raise

if __name__ == "__main__":
    asyncio.run(run())