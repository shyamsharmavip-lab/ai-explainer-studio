import os, sys, json, time, random, asyncio, requests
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

# New Studio UI controls passed from GitHub Actions workflow env
DURATION = os.getenv("DURATION", "60s").strip()
TEMPLATE = os.getenv("TEMPLATE", "cloud-walkthrough").strip()
HUMOR_MODE = os.getenv("HUMOR_MODE", "true").strip().lower() == "true"
INCLUDE_GRAPHS = os.getenv("INCLUDE_GRAPHS", "true").strip().lower() == "true"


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
    narrative_phase: str    # "HOOK", "VALUE", "PROOF", or "CTA"
    step_badge: str         # e.g. "01 / 05 • SALESFORCE BASICS"
    title_dark: str         # Priority 1 top line (2-3 words) e.g. "Learn Salesforce"
    title_blue: str         # Priority 1 second line (2-4 words) e.g. "Create Your First Lead"
    window_app_name: str    # e.g. "Sales", "AWS Console", "Python Studio"
    window_tabs: list[str]  # 4 short navigation tabs
    active_tab_index: int   # 0 to 3
    card_heading: str       # e.g. "Leads"
    card_subheading: str    # e.g. "Find and manage your leads"
    action_button: str      # e.g. "New", "Run", "Deploy"
    form_title: str         # e.g. "New Lead"
    fields: list[UIField]   # 3 UI rows; row 0 has callout_step=1, row 2 has callout_step=2
    visual_emoji: str       # Relevant expressive emoji for this beat e.g. "⚡", "🚀", "🧠"
    graph_metric: str       # Short metric/node badge when graphs enabled e.g. "Latency: 12ms (-84%)"
    takeaway: str           # Crisp 1-sentence key takeaway (max 8 words)
    stepper_index: int      # 0, 1, or 2
    narration: str          # Spoken narration matching target pacing


class VideoPlan(BaseModel):
    platform_slug: str         # "salesforce", "aws", "azure", "python", "powerbi", "excel", "sap", "servicenow", or "techcloud"
    brand_cloud_text: str      # Always overridden to "CloudAndCode60"
    lesson_duration_tag: str   # e.g. "30-SECOND LESSON", "60-SECOND LESSON", or "3-MINUTE DEEP DIVE"
    stepper_labels: list[str]  # 3 short milestone labels e.g. ["Navigate", "Create Lead", "Track"]
    footer_cta: str            # Always overridden to "@CloudAndCode60"
    aspect_ratio: str
    template_id: str
    include_graphs: bool
    beats: list[Beat]


def generate_script_with_retry(client: genai.Client, prompt: str) -> dict:
    preferred_models = [
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash",
        "gemini-3.0-flash",
        "gemini-2.5-flash",
    ]

    # Auto-discover any live Flash text models on this API key as automatic fallback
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
                wait_sec = min(30, (8 * (attempt + 1)) + random.uniform(1, 4))
                time.sleep(wait_sec)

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


def build_duration_instructions(duration: str) -> tuple[str, str]:
    if duration == "30s":
        return (
            "30-SECOND LESSON",
            """Design a crisp 4-beat 30-second video script:
- Beat 1 (HOOK): narrative_phase="HOOK", stepper_index=0. Punchy 8-11 word hook.
- Beat 2 (VALUE): narrative_phase="VALUE", stepper_index=1. Core mechanism/UI step (12-16 words).
- Beat 3 (PROOF): narrative_phase="PROOF", stepper_index=2. Live result / outcome screen (10-14 words).
- Beat 4 (CTA): narrative_phase="CTA", stepper_index=2. Quick wrap-up & follow CTA (8-11 words)."""
        )
    if duration == "3m":
        return (
            "3-MINUTE DEEP DIVE",
            """Design a comprehensive 8-beat 3-minute architectural walkthrough script:
- Beat 1 (HOOK): narrative_phase="HOOK", stepper_index=0. Real-world engineering problem hook (25-32 words).
- Beats 2-6 (VALUE): narrative_phase="VALUE", stepper_index=1. Deep step-by-step architecture, configuration, edge cases, and flow (35-45 words per beat).
- Beat 7 (PROOF): narrative_phase="PROOF", stepper_index=2. Production metrics, logs, and live verification (28-35 words).
- Beat 8 (CTA): narrative_phase="CTA", stepper_index=2. Summary takeaway & subscribe CTA (20-25 words)."""
        )
    # Default: 60s
    return (
        "60-SECOND LESSON",
        """Design a 5-beat 60-second educational video script following the 10-60-20-10 Formula:
- Beat 1 (10% HOOK): narrative_phase="HOOK", stepper_index=0. High-impact beginner hook (10-14 spoken words).
- Beat 2 (30% VALUE): narrative_phase="VALUE", stepper_index=1. Step 1 of UI demonstration (16-22 spoken words).
- Beat 3 (30% VALUE): narrative_phase="VALUE", stepper_index=1. Step 2 of UI demonstration (16-22 spoken words).
- Beat 4 (20% PROOF): narrative_phase="PROOF", stepper_index=2. Live result / verification screen (14-18 spoken words).
- Beat 5 (10% CTA): narrative_phase="CTA", stepper_index=2. Final recap & follow CTA (10-14 spoken words)."""
    )


async def run():
    try:
        notify_webhook("GENERATING_SCRIPT", 20)
        client = genai.Client(api_key=os.environ["GEMINI_API_KEY"].strip())

        duration_tag, beat_structure = build_duration_instructions(DURATION)
        humor_rule = (
            "Include relatable, clever developer humor and punchy conversational wit in the narration—avoid dry textbook phrasing."
            if HUMOR_MODE
            else "Keep the narration crisp, direct, and strictly professional."
        )
        graphs_rule = (
            "Populate `graph_metric` on every beat with concrete benchmark numbers, latency deltas, or node-flow stats (e.g. 'Throughput: 12k req/s', 'Cache Hit: 94%') and pick a vivid `visual_emoji`."
            if INCLUDE_GRAPHS
            else "Keep `graph_metric` minimal (e.g. 'Step Ready') and focus purely on clean UI fields."
        )

        prompt = f"""You are an expert technical video director creating a {ASPECT_RATIO} video about: {TOPIC}.
Selected Visual UI Template: "{TEMPLATE}".
Set `lesson_duration_tag` to "{duration_tag}".

{beat_structure}

Tone & Style Rules:
- {humor_rule}
- {graphs_rule}
- If voice_id is an Indian English voice ({VOICE_ID}), keep phrasing natural and globally clear for Indian & international tech audiences.

Visual UI rules for EVERY beat:
- Detect platform_slug from topic (salesforce, aws, azure, python, powerbi, excel, sap, servicenow, or techcloud).
- Set brand_cloud_text to "CloudAndCode60".
- title_dark: 2-3 punchy words (e.g. "Learn Salesforce").
- title_blue: 2-4 action words (e.g. "Create Your First Lead").
- fields: 3 realistic UI input rows or config values. Set callout_step=1 and a 2-3 word callout_text on row 0, and callout_step=2 and a 2-3 word callout_text on row 2.
- takeaway: 1 crisp sentence (max 8 words) with high clarity."""

        plan = generate_script_with_retry(client, prompt)
        plan["aspect_ratio"] = ASPECT_RATIO
        plan["template_id"] = TEMPLATE
        plan["include_graphs"] = INCLUDE_GRAPHS
        plan["brand_cloud_text"] = "CloudAndCode60"
        plan["footer_cta"] = "Follow @CloudAndCode60 for daily 60s tech lessons"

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