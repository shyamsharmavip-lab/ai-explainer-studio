import os, sys, json, time, random, asyncio, requests
from google import genai
from pydantic import BaseModel
import edge_tts
from gtts import gTTS
from faster_whisper import WhisperModel

PROJECT_ID = sys.argv[1]
USER_PROMPT = sys.argv[2]
VOICE_ID = sys.argv[3] if len(sys.argv) > 3 else "en-US-AndrewNeural"
ASPECT_RATIO = sys.argv[4] if len(sys.argv) > 4 else "9:16"
FPS = int(os.getenv("RENDER_FPS", "60"))

DURATION = os.getenv("DURATION", "60s").strip()
TEMPLATE = os.getenv("TEMPLATE", "ai-automatic").strip()
HUMOR_MODE = os.getenv("HUMOR_MODE", "true").strip().lower() == "true"
INCLUDE_GRAPHS = os.getenv("INCLUDE_GRAPHS", "true").strip().lower() == "true"
ANIMATION_SPEED = float(os.getenv("ANIMATION_SPEED", "1.0"))
VOICE_RATE = os.getenv("VOICE_RATE", "+10%").strip()


def notify_webhook(status: str, progress: int, video_url: str = None, error_msg: str = None):
    webhook_url = os.environ.get("WEBHOOK_URL", "").strip()
    webhook_secret = os.environ.get("WEBHOOK_SECRET", "").strip()
    if not webhook_url:
        print(f"[Webhook skipped] {status} ({progress}%)")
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


class SceneNode(BaseModel):
    label: str
    sublabel: str
    icon: str
    color: str


class Scene(BaseModel):
    id: str
    # One of the 8 cardless templates (never repeat consecutively)
    scene_template: str
    # "floating_3d" | "kinetic_type" | "floating_code" | "connected_arch" |
    # "exploded_3d" | "dynamic_compare" | "orbital" | "cinematic_flow"
    accent_color: str         # Primary hex glow e.g. "#38BDF8"
    secondary_color: str      # Secondary hex glow e.g. "#A855F7"
    eyebrow: str              # Short uppercase tag e.g. "APEX ENGINE"
    headline_top: str         # 1-3 bold words
    headline_accent: str      # 1-3 bold words in glowing gradient
    hero_icon: str            # Single expressive emoji
    # Content slots used by the chosen template
    nodes: list[SceneNode]    # 3-5 items for connected_arch, exploded_3d, orbital
    code_lines: list[str]     # 4-8 lines for floating_code
    code_language: str        # e.g. "apex", "python", "json"
    compare_bad_title: str    # For dynamic_compare e.g. "SOQL in Loop"
    compare_bad_stat: str     # e.g. "101 Queries • 420ms"
    compare_good_title: str   # e.g. "Bulkified Set<Id>"
    compare_good_stat: str    # e.g. "1 Query • 18ms"
    kinetic_words: list[str]  # 3-5 punchy high-impact words for kinetic_type / cinematic_flow
    narration: str            # Spoken voiceover text


class VideoPlan(BaseModel):
    brand_cloud_text: str
    lesson_duration_tag: str
    aspect_ratio: str
    fps: int
    animation_speed: float
    scenes: list[Scene]


def generate_script_with_retry(client: genai.Client, prompt: str) -> dict:
    preferred_models = [
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash",
        "gemini-3.0-flash",
        "gemini-2.5-flash",
    ]
    try:
        available = [
            m.name.replace("models/", "")
            for m in client.models.list()
            if "flash" in m.name.lower()
            and "tts" not in m.name.lower()
            and "image" not in m.name.lower()
            and "audio" not in m.name.lower()
            and "live" not in m.name.lower()
        ]
        for m_name in available:
            if m_name not in preferred_models:
                preferred_models.append(m_name)
    except Exception as list_err:
        print(f"[Gemini model list warning]: {list_err}")

    last_err = None
    for model_name in preferred_models:
        for attempt in range(3):
            try:
                print(f"[Gemini] Trying {model_name} (attempt {attempt + 1}/3)...")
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
                time.sleep(min(30, (8 * (attempt + 1)) + random.uniform(1, 4)))
    raise RuntimeError(f"All Gemini models unavailable after retries: {last_err}")


async def synthesize_audio(text: str, voice_id: str, out_path: str):
    clean_text = (text or "Let us dive in.").strip()
    for attempt in range(3):
        try:
            comm = edge_tts.Communicate(clean_text, voice_id, rate=VOICE_RATE)
            await comm.save(out_path)
            if os.path.exists(out_path) and os.path.getsize(out_path) > 0:
                return
        except Exception as e:
            print(f"[edge-tts attempt {attempt + 1} failed]: {e}")
            await asyncio.sleep(2)
    gTTS(text=clean_text, lang="en").save(out_path)


def build_scene_count(duration: str) -> str:
    if duration in ("15s", "30s"):
        return "Create 4 fast-paced scenes (8-14 spoken words each)."
    if duration in ("3m", "5m"):
        return "Create 8 detailed scenes (25-40 spoken words each)."
    return "Create 6 dynamic scenes (12-18 spoken words each)."


async def run():
    try:
        notify_webhook("GENERATING_SCRIPT", 20)
        client = genai.Client(api_key=os.environ["GEMINI_API_KEY"].strip())
        pacing_rule = build_scene_count(DURATION)
        humor_rule = "Add sharp, relatable developer wit." if HUMOR_MODE else "Keep it sleek and technical."

        prompt = f"""You are a senior After Effects motion graphics director designing a CARDLESS, full-screen {ASPECT_RATIO} YouTube Short from this prompt:

\"\"\"{USER_PROMPT}\"\"\"

{pacing_rule}
Tone: {humor_rule}

CRITICAL TEMPLATE RULES:
- Use ONLY these 8 `scene_template` values:
  1. "floating_3d" (glowing 3D hero emblem with depth rings & floating particles)
  2. "kinetic_type" (huge bouncy, staggered kinetic words flying in)
  3. "floating_code" (syntax-highlighted code typing directly on the dark space)
  4. "connected_arch" (free-floating tech nodes linked by animated glowing SVG lines)
  5. "exploded_3d" (layered components separating in 3D space with depth parallax)
  6. "dynamic_compare" (giant floating ❌ vs ✅ animated before/after comparison)
  7. "orbital" (central glowing core surrounded by orbiting tech icons)
  8. "cinematic_flow" (flowing neon light ribbons & dramatic kinetic headline)
- NEVER repeat the same `scene_template` in consecutive scenes!
- Always populate `nodes` (3-4 items), `code_lines` (4-6 crisp lines), `kinetic_words` (3-4 punchy words), and comparison fields so every template has rich content.
- Set `brand_cloud_text` to "CloudAndCode60"."""

        plan = generate_script_with_retry(client, prompt)
        plan["aspect_ratio"] = ASPECT_RATIO
        plan["fps"] = FPS
        plan["animation_speed"] = max(0.5, min(2.0, ANIMATION_SPEED))
        plan["brand_cloud_text"] = "CloudAndCode60"
        plan["lesson_duration_tag"] = f"{DURATION.upper()} • MOTION"

        notify_webhook("SYNTHESIZING_AUDIO", 45)
        whisper = WhisperModel("tiny.en", device="cpu", compute_type="int8")
        audio_dir = "worker/video-engine/public/audio"
        os.makedirs(audio_dir, exist_ok=True)

        for idx, scene in enumerate(plan["scenes"]):
            mp3_path = f"{audio_dir}/beat_{idx}.mp3"
            await synthesize_audio(scene["narration"], VOICE_ID, mp3_path)

            segments, _ = whisper.transcribe(mp3_path, word_timestamps=True)
            words = [
                {
                    "word": w.word.strip(),
                    "startFrame": int(round(w.start * FPS)),
                    "endFrame": int(round(w.end * FPS)),
                }
                for seg in segments
                for w in seg.words
            ]
            last_frame = words[-1]["endFrame"] if words else FPS * 3
            scene["audioFile"] = f"audio/beat_{idx}.mp3"
            scene["durationInFrames"] = max(FPS * 2, last_frame + int(FPS * 0.45))
            scene["words"] = words

        with open("worker/video-engine/src/manifest.json", "w") as f:
            json.dump(plan, f, indent=2)

        notify_webhook("RENDERING_VIDEO", 70)
    except Exception as e:
        notify_webhook("FAILED", 0, error_msg=str(e))
        raise


if __name__ == "__main__":
    asyncio.run(run())