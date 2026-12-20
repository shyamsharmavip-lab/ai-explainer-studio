import os, sys, json, time, random, hashlib, asyncio, requests, subprocess
from google import genai
from pydantic import BaseModel
import edge_tts
from faster_whisper import WhisperModel

PROJECT_ID = sys.argv[1]
USER_PROMPT = sys.argv[2]
VOICE_ID = (sys.argv[3] if len(sys.argv) > 3 else "").strip() or "en-IN-PrabhatNeural"
ASPECT_RATIO = (sys.argv[4] if len(sys.argv) > 4 else "").strip() or "9:16"

FPS = int(os.getenv("RENDER_FPS", "30"))
DURATION = os.getenv("DURATION", "60s").strip()
THEME = os.getenv("THEME", "cinematic-tech").strip()
LANGUAGE = os.getenv("LANGUAGE", "hinglish").strip().lower()
AUDIENCE_LEVEL = os.getenv("AUDIENCE_LEVEL", "intermediate").strip()
HUMOR_MODE = os.getenv("HUMOR_MODE", "true").strip().lower() == "true"
INCLUDE_GRAPHS = os.getenv("INCLUDE_GRAPHS", "true").strip().lower() == "true"
ENABLE_SFX = os.getenv("ENABLE_SFX", "true").strip().lower() == "true"
ENABLE_BGM = os.getenv("ENABLE_BGM", "true").strip().lower() == "true"

VOICE_SPEED = max(0.75, min(1.5, float(os.getenv("VOICE_SPEED", "1.05"))))
VIDEO_SPEED = max(0.5, min(2.0, float(os.getenv("VIDEO_SPEED", "1.0"))))

ALLOWED_MALE_HINGLISH_VOICES = [
    "en-IN-PrabhatNeural",
    "hi-IN-MadhurNeural",
]

CACHE_DIR = "worker/.cache/tts"
os.makedirs(CACHE_DIR, exist_ok=True)


def notify_webhook(status: str, progress: int, video_url: str = None, error_msg: str = None):
    webhook_url = os.environ.get("WEBHOOK_URL", "").strip()
    webhook_secret = os.environ.get("WEBHOOK_SECRET", "").strip()
    if not webhook_url:
        print(f"[Webhook skipped] {status} ({progress}%) {error_msg or ''}")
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


def chunk_long_prompt(text: str, max_chars: int = 18000) -> list[str]:
    cleaned = text.strip()
    if len(cleaned) <= max_chars:
        return [cleaned]
    chunks, current = [], []
    current_len = 0
    for para in cleaned.split("\n\n"):
        if current_len + len(para) > max_chars and current:
            chunks.append("\n\n".join(current))
            current = [para]
            current_len = len(para)
        else:
            current.append(para)
            current_len += len(para)
    if current:
        chunks.append("\n\n".join(current))
    return chunks


class DiagramNode(BaseModel):
    id: str
    label: str
    sublabel: str
    icon: str
    color: str
    key_badge: str = ""


class DiagramEdge(BaseModel):
    from_id: str
    to_id: str
    label: str = ""


class ChartBar(BaseModel):
    label: str
    value: float
    unit: str
    color: str


class Scene(BaseModel):
    id: str
    phase: str
    scene_template: str
    accent_color: str
    secondary_color: str
    eyebrow: str
    headline_top: str
    headline_accent: str
    hero_icon: str
    code_language: str
    code_lines: list[str]
    code_error_line: int
    code_before_lines: list[str]
    code_after_lines: list[str]
    terminal_output: list[str]
    is_simulated_output: bool
    nodes: list[DiagramNode]
    edges: list[DiagramEdge]
    chart_bars: list[ChartBar]
    is_illustrative_data: bool
    compare_bad_title: str
    compare_bad_stat: str
    compare_good_title: str
    compare_good_stat: str
    kinetic_words: list[str]
    sfx_cue: str
    narration: str


class VideoPlan(BaseModel):
    brand_cloud_text: str
    lesson_duration_tag: str
    aspect_ratio: str
    width: int
    height: int
    fps: int
    theme: str
    language: str
    voice_id: str
    voice_speed: float
    video_speed: float
    enable_sfx: bool
    enable_bgm: bool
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
            and not any(x in m.name.lower() for x in ("tts", "image", "audio", "live"))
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


def summarize_chunk(client: genai.Client, chunk: str, idx: int, total: int) -> str:
    summary_prompt = (
        f"You are preparing chunk {idx}/{total} of a technical video prompt. "
        "Preserve ALL code blocks, exact identifiers, technical instructions, visual cues, "
        "and numbers concisely. Do not drop any code or requirements.\n\n"
        f"{chunk}"
    )
    res = client.models.generate_content(model="gemini-3.5-flash-lite", contents=summary_prompt)
    return res.text or chunk[:4000]


def voice_rate_to_edge_str(speed: float) -> str:
    pct = int(round((speed - 1.0) * 100))
    return f"+{pct}%" if pct >= 0 else f"{pct}%"


async def synthesize_hinglish_male(text: str, preferred_voice: str, rate_str: str, out_path: str) -> str:
    clean_text = (text or "").strip()
    if not clean_text:
        raise RuntimeError("Empty narration text provided to TTS.")

    candidates = [preferred_voice] if preferred_voice in ALLOWED_MALE_HINGLISH_VOICES else []
    for v in ALLOWED_MALE_HINGLISH_VOICES:
        if v not in candidates:
            candidates.append(v)

    cache_key = hashlib.sha256(f"{candidates[0]}|{rate_str}|{clean_text}".encode("utf-8")).hexdigest()
    cached_mp3 = os.path.join(CACHE_DIR, f"{cache_key}.mp3")
    if os.path.exists(cached_mp3) and os.path.getsize(cached_mp3) > 512:
        with open(cached_mp3, "rb") as src, open(out_path, "wb") as dst:
            dst.write(src.read())
        return candidates[0]

    errors = []
    for voice in candidates:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(clean_text, voice, rate=rate_str)
                await comm.save(out_path)
                if os.path.exists(out_path) and os.path.getsize(out_path) > 512:
                    with open(out_path, "rb") as src, open(cached_mp3, "wb") as dst:
                        dst.write(src.read())
                    print(f"[TTS OK] voice={voice} rate={rate_str} bytes={os.path.getsize(out_path)}")
                    return voice
            except Exception as e:
                errors.append(f"{voice} attempt {attempt + 1}: {e}")
                await asyncio.sleep(2)

    raise RuntimeError(
        "CRITICAL: No compatible Indian male Hinglish TTS voice succeeded. "
        f"Tried {candidates}. Refusing silent English/female fallback. Details: {errors}"
    )


def get_audio_duration_sec(mp3_path: str) -> float:
    try:
        out = subprocess.check_output(
            [
                "ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1", mp3_path,
            ],
            text=True,
        ).strip()
        return max(0.5, float(out))
    except Exception:
        return 3.0


def has_urdu_script(text: str) -> bool:
    return any("\u0600" <= ch <= "\u06FF" or "\u0750" <= ch <= "\u077F" for ch in text)


def build_punchline_captions(scene: dict, audio_frames: int) -> list[dict]:
    """
    Build short punchline captions instead of displaying every single word
    of the full voiceover script on screen.
    """
    # Prefer scene kinetic_words if available and clean (no Urdu script)
    punch_tokens = [
        w.strip()
        for w in (scene.get("kinetic_words") or [])
        if w and w.strip() and not has_urdu_script(w)
    ]

    # Fallback: use short headline_top + headline_accent punchline
    if not punch_tokens:
        headline_text = f"{scene.get('headline_top', '')} {scene.get('headline_accent', '')}".strip()
        punch_tokens = [t for t in headline_text.split() if t.strip() and not has_urdu_script(t)]

    # Final fallback: first 5 words of narration
    if not punch_tokens:
        narration_tokens = [t for t in (scene.get("narration") or "").split() if t.strip() and not has_urdu_script(t)]
        punch_tokens = narration_tokens[:5]

    # Cap to a concise punchline (max 5-6 words)
    punch_tokens = punch_tokens[:6]
    if not punch_tokens:
        return []

    step = audio_frames / len(punch_tokens)
    return [
        {
            "word": tok,
            "startFrame": int(round(i * step)),
            "endFrame": int(round((i + 1) * step)),
        }
        for i, tok in enumerate(punch_tokens)
    ]


async def run():
    try:
        notify_webhook("GENERATING_SCRIPT", 15)
        client = genai.Client(api_key=os.environ["GEMINI_API_KEY"].strip())

        chunks = chunk_long_prompt(USER_PROMPT)
        if len(chunks) > 1:
            print(f"[Long Prompt] Chunking into {len(chunks)} segments...")
            condensed = [summarize_chunk(client, c, i + 1, len(chunks)) for i, c in enumerate(chunks)]
            effective_prompt = "\n\n---\n\n".join(condensed)
        else:
            effective_prompt = chunks[0]

        is_portrait = ASPECT_RATIO.strip() == "9:16"
        width = 1080 if is_portrait else (1080 if ASPECT_RATIO in ("1:1", "4:5") else 1920)
        height = 1920 if is_portrait else (1080 if ASPECT_RATIO == "1:1" else (1350 if ASPECT_RATIO == "4:5" else 1080))

        narration_rule = (
            "Write `narration` in natural Indian male Hinglish (strictly Devanagari Hindi mixed with English technical terms, "
            "e.g. 'अगर आप Salesforce Developer हैं, तो ये SOQL mistake आपका पूरा transaction fail कर सकती है।'). "
            "NEVER use Urdu / Perso-Arabic script anywhere. Keep technical terms (Apex, SOQL, Trigger, API, SQL, JSON, Loop, Set<Id>) in English."
            if LANGUAGE == "hinglish"
            else "Write crisp, globally clear technical narration."
        )

        humor_rule = "Add subtle relatable developer humor without fluff." if HUMOR_MODE else "Keep tone sharp and direct."

        prompt = f"""You are a senior technical YouTube Shorts director creating a native {width}x{height} ({ASPECT_RATIO}) video at {FPS} FPS.
Target Duration: {DURATION} | Audience: {AUDIENCE_LEVEL} | Theme: {THEME}.

User Prompt / Script Instructions:
\"\"\"{effective_prompt}\"\"\"

RETENTION RULES:
- Scene 1 MUST be a strong 1-3 second visual hook (phase="HOOK"). Zero intros like "Hi guys welcome back".
- Introduce a meaningful visual change every 2-4 seconds (micro-hooks, demos, solution reveal, crisp takeaway).
- NEVER repeat the same `scene_template` consecutively.
- Choose from: "kinetic_type", "floating_code", "code_diff", "connected_arch", "er_diagram", "bar_chart", "dynamic_compare", "orbital", "cinematic_flow".
- If code output is shown, set `is_simulated_output=true` unless literally executed.
- If chart data is illustrative, set `is_illustrative_data=true` — never fabricate real-world benchmarks.

CAPTION & PUNCHLINE RULES:
- Populate `kinetic_words` with ONLY 3 to 5 punchline words per scene (e.g., ["ये", "Salesforce", "वीडियो"] or ["SOQL", "Limit", "Saved!"]) in pure Devanagari Hindi or English. NEVER copy the whole narration.

NARRATION RULES:
- {narration_rule}
- {humor_rule}
- Set `brand_cloud_text` to "CloudAndCode60"."""

        plan = generate_script_with_retry(client, prompt)
        plan["aspect_ratio"] = ASPECT_RATIO
        plan["width"] = width
        plan["height"] = height
        plan["fps"] = FPS
        plan["theme"] = THEME
        plan["language"] = LANGUAGE
        plan["voice_speed"] = VOICE_SPEED
        plan["video_speed"] = VIDEO_SPEED
        plan["enable_sfx"] = ENABLE_SFX
        plan["enable_bgm"] = ENABLE_BGM
        plan["brand_cloud_text"] = "CloudAndCode60"
        plan["lesson_duration_tag"] = f"{DURATION.upper()} • SHORTS"

        notify_webhook("SYNTHESIZING_AUDIO", 40)
        rate_str = voice_rate_to_edge_str(VOICE_SPEED)
        whisper = WhisperModel("base", device="cpu", compute_type="int8")

        audio_dir = "worker/video-engine/public/audio"
        os.makedirs(audio_dir, exist_ok=True)

        used_voice = VOICE_ID
        for idx, scene in enumerate(plan["scenes"]):
            mp3_path = f"{audio_dir}/beat_{idx}.mp3"
            used_voice = await synthesize_hinglish_male(scene["narration"], VOICE_ID, rate_str, mp3_path)

            duration_sec = get_audio_duration_sec(mp3_path)
            audio_frames = int(round((duration_sec * FPS) / VIDEO_SPEED))

            # Transcribe strictly as Hindi (hi) with English tech-term preservation
            whisper_lang = "hi" if LANGUAGE in ("hinglish", "hindi") else "en"
            segments, _ = whisper.transcribe(
                mp3_path,
                language=whisper_lang,
                task="transcribe",
                initial_prompt=scene["narration"],
                word_timestamps=True,
                beam_size=5,
            )

            # Use short punchline captions (pure Devanagari Hindi + English, zero Urdu)
            words = build_punchline_captions(scene, audio_frames)

            # Log warning if Whisper returned Urdu script (for debugging visibility)
            for seg in segments:
                if has_urdu_script(seg.text or ""):
                    print(f"[Caption Guard] Blocked Urdu output in scene {idx}; using punchline captions.")
                    break

            scene["audioFile"] = f"audio/beat_{idx}.mp3"
            scene["durationInFrames"] = max(FPS * 2, audio_frames + int(FPS * 0.35))
            scene["words"] = words

        plan["voice_id"] = used_voice

        with open("worker/video-engine/src/manifest.json", "w", encoding="utf-8") as f:
            json.dump(plan, f, indent=2, ensure_ascii=False)

        notify_webhook("RENDERING_VIDEO", 70)
    except Exception as e:
        notify_webhook("FAILED", 0, error_msg=str(e))
        raise


if __name__ == "__main__":
    asyncio.run(run())