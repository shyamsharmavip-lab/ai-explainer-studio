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
    label: str          # Left label e.g. "Trigger Name", "No. of SOQL", "SELECT Id, Name"
    value: str          # Right input value e.g. "AccountTrigger", "101 Queries", "SUCCESS"
    is_success: bool    # True to render green pill badge (e.g. "SUCCESS"), False for standard box
    is_code: bool       # True to style as monospace code line


class Beat(BaseModel):
    id: str
    narrative_phase: str      # "HOOK", "VALUE", "PROOF", or "CTA"
    hero_emoji: str           # Large left hero badge emoji e.g. "⚡", "💻", "🗄️", "📊", "🔔"
    title_dark: str           # Top bold line (2 words) e.g. "Master Salesforce"
    title_blue: str           # Second bold line (2-3 words) e.g. "Crush Governor Limits"
    topic_tags: list[str]     # 2 or 3 short pill tags e.g. ["Apex", "Best Practices"]
    breadcrumb_path: str      # e.g. "Developer Console  >  Execution Log"
    card_heading: str         # e.g. "The Dreaded Error", "Collect IDs in a Set"
    card_badge_type: str      # "alert" (red LIMIT EXCEEDED) or "button" (blue Save / Execute / Follow +)
    card_badge_text: str      # e.g. "LIMIT EXCEEDED", "Save", "Execute", "Follow +"
    section_title: str        # e.g. "Trigger Parameters", "SOQL Query", "Debug Summary"
    fields: list[UIField]     # 3 to 4 rows inside the console card
    takeaway_emoji: str       # Left badge emoji in bottom dark pill e.g. "🎯", "✅", "🚀", "📈", "⭐"
    takeaway: str             # Crisp 1-sentence takeaway (max 7 words) e.g. "Never query inside loops."
    narration: str            # Spoken narration matching target pacing


class VideoPlan(BaseModel):
    platform_slug: str
    brand_cloud_text: str
    lesson_duration_tag: str
    footer_cta: str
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
- Beat 1 (HOOK): narrative_phase="HOOK". Punchy 8-11 word hook.
- Beat 2 (VALUE): narrative_phase="VALUE". Core mechanism/UI step (12-16 words).
- Beat 3 (PROOF): narrative_phase="PROOF". Live result / outcome screen (10-14 words).
- Beat 4 (CTA): narrative_phase="CTA". Quick wrap-up & follow CTA (8-11 words)."""
        )
    if duration == "3m":
        return (
            "3-MINUTE DEEP DIVE",
            """Design a comprehensive 8-beat 3-minute architectural walkthrough script:
- Beat 1 (HOOK): narrative_phase="HOOK". Real-world engineering problem hook (25-32 words).
- Beats 2-6 (VALUE): narrative_phase="VALUE". Deep step-by-step architecture, configuration, edge cases, and flow (35-45 words per beat).
- Beat 7 (PROOF): narrative_phase="PROOF". Production metrics, logs, and live verification (28-35 words).
- Beat 8 (CTA): narrative_phase="CTA". Summary takeaway & subscribe CTA (20-25 words)."""
        )
    return (
        "60-SECOND LESSON",
        """Design a 5-beat 60-second educational video script following the 10-60-20-10 Storyboard Formula:
- Beat 1 (HOOK): narrative_phase="HOOK". Identify common error/problem (10-14 spoken words). Use card_badge_type="alert" (e.g. "LIMIT EXCEEDED" or "BOTTLENECK").
- Beat 2 (VALUE): narrative_phase="VALUE". Step 1 solution / setup (16-22 spoken words). Use card_badge_type="button" (e.g. "Save").
- Beat 3 (VALUE): narrative_phase="VALUE". Step 2 optimized query / execution (16-22 spoken words). Use card_badge_type="button" (e.g. "Execute").
- Beat 4 (PROOF): narrative_phase="PROOF". Execution success & metrics (14-18 spoken words). Set is_success=True on the final status row (e.g. value="SUCCESS").
- Beat 5 (CTA): narrative_phase="CTA". Channel recap & follow tip (10-14 spoken words). Use breadcrumb_path="CloudAndCode60  >  Next Steps" and card_badge_text="Follow +"."""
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
            "Include concrete benchmark numbers, latency deltas, and query counts in the card fields (e.g. '101 Queries' -> '1 (Optimized)', '240 ms' -> '8 ms')."
            if INCLUDE_GRAPHS
            else "Keep card fields clean and focused on configuration steps."
        )

        prompt = f"""You are an expert technical video director creating a {ASPECT_RATIO} storyboard video about: {TOPIC}.
Set `lesson_duration_tag` to "{duration_tag}".

{beat_structure}

Tone & Style Rules:
- {humor_rule}
- {graphs_rule}
- If voice_id is an Indian English voice ({VOICE_ID}), keep phrasing natural and globally clear.

Storyboard Visual Rules for EVERY beat:
- Detect platform_slug from topic (salesforce, aws, azure, python, powerbi, excel, sap, servicenow, or techcloud).
- hero_emoji: choose a distinct, relevant emoji per beat (e.g. Beat 1 "⚡", Beat 2 "💻", Beat 3 "🗄️", Beat 4 "📊", Beat 5 "🔔").
- title_dark: 2 punchy words (e.g. "Master Salesforce", "Refactor Code", "Query Once", "Verify Results", "Keep Coding").
- title_blue: 2-3 action words (e.g. "Crush Governor Limits", "Collect IDs First", "Bulkify SOQL Queries").
- topic_tags: 2 or 3 crisp pill labels (e.g. ["Apex", "Best Practices"] or ["SOQL", "Bulkify", "Scalable"]).
- breadcrumb_path: clean console path with ' > ' (e.g. "Developer Console  >  Execution Log").
- fields: 3 or 4 realistic rows matching the beat. For code/query lines set is_code=True. For final pass/success status set is_success=True.
- takeaway_emoji: distinct emoji matching the takeaway (e.g. "🎯", "✅", "🚀", "📈", "⭐").
- takeaway: 1 crisp sentence (max 7 words) with high clarity."""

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