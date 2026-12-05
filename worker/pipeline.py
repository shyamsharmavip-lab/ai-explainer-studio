import os, sys, json, time, asyncio, requests
from google import genai
from pydantic import BaseModel
import edge_tts
from gtts import gTTS
from faster_whisper import WhisperModel

PROJECT_ID = sys.argv[1]
TOPIC = sys.argv[2]
VOICE_ID = sys.argv[3] if len(sys.argv) > 3 else "en-US-AndrewNeural"
ASPECT_RATIO = sys.argv[4] if len(sys.argv) > 4 else "9:16"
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

class UIField(BaseModel):
    label: str
    value: str
    callout_step: int  # 1 = left callout badge, 2 = right callout badge, 0 = none
    callout_text: str  # Short 2-3 word action label e.g. "Add Lead Details"

class Beat(BaseModel):
    id: str
    narrative_phase: str   # "HOOK", "VALUE", "PROOF", or "CTA"
    step_badge: str        # e.g. "01 / 05 • SALESFORCE BASICS"
    title_dark: str        # Priority 1 top line (2-3 words) e.g. "Learn Salesforce"
    title_blue: str        # Priority 1 second line (2-4 words) e.g. "Create Your First Lead"
    window_app_name: str   # e.g. "Sales", "AWS Console", "Python Studio"
    window_tabs: list[str] # 4 short navigation tabs
    active_tab_index: int  # 0 to 3
    card_heading: str      # e.g. "Leads"
    card_subheading: str   # e.g. "Find and manage your leads"
    action_button: str     # e.g. "New", "Run", "Deploy"
    form_title: str        # e.g. "New Lead"
    fields: list[UIField]  # 3 UI rows; row 0 has callout_step=1, row 2 has callout_step=2
    takeaway: str          # Crisp 1-sentence key takeaway (max 8 words)
    stepper_index: int     # 0, 1, or 2
    narration: str         # Spoken narration matching target pacing

class VideoPlan(BaseModel):
    platform_slug: str        # "salesforce", "aws", "azure", "python", "powerbi", "excel", "sap", "servicenow", or "techcloud"
    brand_cloud_text: str     # e.g. "salesforce"
    lesson_duration_tag: str  # "60-SECOND LESSON"
    stepper_labels: list[str] # 3 short milestone labels e.g. ["Navigate", "Create Lead", "Track"]
    footer_cta: str           # e.g. "Follow for more Salesforce tips"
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
                if "404" in err_str or "NOT_FOUND" in err_str:
                    break
                time.sleep(8 * (attempt + 1))
    raise RuntimeError(f"All Gemini models unavailable after retries: {last_err}")

async def synthesize_audio(text: str, voice_id: str, out_path: str):
    clean_text = (text or "Let us examine this step.").strip()
    for attempt in range(3):
        try:
            comm = edge_tts.Communicate(clean_text, voice_id, rate="+10%")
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
        prompt = f"""Design a 5-beat vertical 60-second educational video script about: {TOPIC}.
        Follow the 10-60-20-10 Educational Shorts Formula strictly:
        - Beat 1 (10% HOOK): narrative_phase="HOOK", stepper_index=0. High-impact beginner hook (10-14 spoken words).
        - Beat 2 (30% VALUE): narrative_phase="VALUE", stepper_index=1. Step 1 of UI demonstration (16-22 spoken words).
        - Beat 3 (30% VALUE): narrative_phase="VALUE", stepper_index=1. Step 2 of UI demonstration (16-22 spoken words).
        - Beat 4 (20% PROOF): narrative_phase="PROOF", stepper_index=2. Live result / verification screen (14-18 spoken words).
        - Beat 5 (10% CTA): narrative_phase="CTA", stepper_index=2. Final recap & follow CTA (10-14 spoken words).

        Visual UI rules for EVERY beat:
        - Detect platform_slug from topic (salesforce, aws, azure, python, powerbi, excel, sap, servicenow, or techcloud).
        - title_dark: 2-3 punchy words (e.g. "Learn Salesforce").
        - title_blue: 2-4 action words (e.g. "Create Your First Lead").
        - fields: 3 realistic UI input rows or config values. Set callout_step=1 and a 2-3 word callout_text on row 0, and callout_step=2 and a 2-3 word callout_text on row 2.
        - takeaway: 1 crisp sentence (max 8 words) with high clarity."""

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
            beat["durationInFrames"] = max(150, last_frame + 30)
            beat["words"] = words

        with open("worker/video-engine/src/manifest.json", "w") as f:
            json.dump(plan, f, indent=2)

        notify_webhook("RENDERING_VIDEO", 70)
    except Exception as e:
        notify_webhook("FAILED", 0, error_msg=str(e))
        raise

if __name__ == "__main__":
    asyncio.run(run())