# AI Explainer Studio 3.11.0 · Cinematic Office & Bug Chase · CloudAndCode60

A prompt-driven technical video studio. Existing Next.js portal, GitHub Actions render workflow, Gemini plan generation, Edge TTS narration, Supabase projects and legacy Remotion templates are retained.

## 3.11.0 Cinematic Office & Bug Chase

- Eight additional composited office variants are included alongside the three original rooms.
- Three original rendered 3D office presets: Neon Detective Office, Sunlit Startup Studio, and Cyber Command Office.
- The combined **Tech Detective × Bug Hunter · Cinematic 3D** coordinates the existing immersive presenter's pursuit, reaching arm and a rendered metallic bug's path; the catch locks the bug to the projected palm and holds it inside a containment ring.
- Original 3.10 combined procedural room remains selectable as Classic 2.5D; all previous presets and the Colorful Hybrid default are retained (45 worlds total after the office expansion).
- Native portrait/landscape assets and software-compatible rendering; the presenter remains the existing textured 2.5D rig rather than a newly modeled volumetric avatar.
- [Cinematic Office guide](CINEMATIC_OFFICE_GUIDE.md), [implementation report](IMPLEMENTATION_REPORT_3.11.0.md), and sample `worker/video-engine/examples/detective-bug-hunter-3d-demo.json`.

## 3.10.0 Interactive Tech Adventure Edition (historical)

- Three selectable worlds: Tech Detective, Bug Hunting, and **Tech Detective × Bug Hunter** (the combined story universe).
- Five scene-aware phases: threat, investigation, chase, containment, and restoration. The phase planner preserves your actual narration, code, diagrams and storyboard template.
- Original procedural 2.5D sets, articulated digital bugs, animated clues, scanning magnifier, data trails and a containment field. They run in the existing renderer using deterministic timeline motion.
- Compatible with the existing immersive presenter, adaptive outfits, phase-directed gestures, voice/lip sync, camera settings and all four aspect ratios.
- The existing 30 presets and default Colorful Hybrid are retained. Automatic/Hybrid now include 33 presets.
- Use the [Tech Adventure guide](TECH_ADVENTURE_GUIDE.md) and the example in `worker/video-engine/examples/detective-bug-hunter-demo.json`.

## 3.9.1 Resilient AI Generation Edition (retained)

- Bounded model switching and a per-request wall-clock timeout on the hosted Linux worker. No unbounded Gemini model-list expansion or hidden SDK retries.
- Gemini defaults to Flash-Lite then Flash; optional OpenAI/Claude alternate providers are explicitly enabled by repository settings.
- Private project-scoped script checkpoints written before audio synthesis, reused on same-job reruns.
- Manual script mode accepts exact narration paragraphs or structured scene JSON without any text-AI calls.
- Clear actionable failure status in the portal. Failed AI duration adjustments keep the prior good synchronized plan.
- **Unchanged**: the version 3.9 presenter, wardrobe, walking, gestures, camera, all 30 universes, visual assets, Remotion renderer and voice selection.
- Start with [3.9.1 install and recovery guide](AI_RECOVERY_GUIDE_3.9.1.md). The recovery checkpoint format remains compatible with 3.9.1.

## 3.9 Immersive Presenter Edition (retained)

- Full-body, illustrated tech mentor with the existing recognizable face, glasses and speech-driven facial rig.
- Adaptive jacket colors and coordinated dark trousers, denim or chinos and shoes for all twelve colorful worlds.
- Frame-deterministic two-step arrival, settling stance, foot shadows, stage-oriented gestures and a synchronized technical focal highlight.
- Eased push-in and pan shared by the universe, foreground and presenter; title and captions remain fixed.
- Independent wardrobe, walking and camera controls in Video configuration → 3D Avatar Presenter. Prior presenter styles and legacy 2D remain selectable.
- See [Immersive Presenter Guide](IMMERSIVE_PRESENTER_GUIDE.md) and [3.9 implementation report](IMPLEMENTATION_REPORT_3.9_IMMERSIVE.md).

## 3.8 Colorful Cinematic Universe Edition (retained)

- New collection of 12 vivid, original stylized 3D-art environments: Cloud Candy City, Tropical Tech Island, Rainbow Data Factory, Solar Circuit Desert, Crystal Code Cavern, Holographic Aquarium, Neon Arcade Lab, Pixel Adventure World, Startup Sky Garden, Retro Computer Museum, Origami Data Planet, and Space Carnival.
- 30 total worlds: the 18 classic procedural presets are still available, along with the 12 new environments.
- New default **Colorful Hybrid** chooses from only the colorful collection; manual selection, Colorful Automatic, global Automatic/Hybrid and Original background remain independent of the storyboard animation template.
- Local production assets, timeline-based camera drift, themed particles, grade controls, transition effects and localized legibility treatment keep the visuals bright behind the technical foreground.
- Open the colorful gallery from Video configuration → Universe Style Engine. Every thumbnail uses the same asset as the real renderer.
- Full installation and demo reproduction: [Colorful Universe Guide](COLORFUL_UNIVERSE_GUIDE.md).
- [3.8 implementation report](IMPLEMENTATION_REPORT_3.8_COLORFUL.md) documents verification and boundaries.

## 3.7 Cinematic Universe Edition (historical)

- The **Universe Style Engine** appears directly below Storyboard / visual style. Universe backgrounds and storyboard subjects are independent.
- 18 distinct animated environments plus Original Background, AI Automatic (topic-level), and Hybrid Multi-Universe (scene-level).
- Defaults: Glassmorphism, Cinematic lighting, Dynamic motion, 45% intensity, Seamless portal, all environment controls enabled.
- Full production path: Studio → jobs API → GitHub workflow config JSON → dispatch validation → worker scene plan → Remotion composition.
- Existing 3.6 presenter rig, lip sync, presence scheduling, technical geometry, audio/voice pipeline, caption timing, and export configuration are retained.
- See [Universe Guide](UNIVERSE_GUIDE.md) and [3.7 implementation report](IMPLEMENTATION_REPORT_3.7_UNIVERSE.md) for installation, presets, and evidence.

## 3.5 Face Anchor Hotfix
- Mouth shapes are applied in the original face texture coordinates **before** mesh skinning; there is no floating mouth overlay.
- Explicit nose/upper-face mask and guarded facial morphs prevent speech-driven changes above the mouth region.
- Greater head and torso movement; smoothed outward hand gestures reduce inward deformation into the jacket.
- Cloud render installs Noto Devanagari fonts for Hindi captions.
- All 12 storyboard templates, voice presets and 60% presenter scheduling are retained.
- See [3.5 hotfix report](IMPLEMENTATION_REPORT_3.5.md).

## 3.4 Natural Presenter Edition
- Keeps the original approved cartoon mentor and 60% hook/left/right/ending presenter timing.
- Eight localized textured mouth poses replace the artificial drawn mouth cavity and teeth. Existing timed segment/audio cue and word/audio fallback remain.
- Phrase-driven alternating arm/wrist gestures, restrained head nods, brows, smiles and irregular blinks; no mirrored repetitive waving.
- Indian Tech Mentor (155 WPM planning target, -3Hz pitch) now default; Energetic Tech Creator and Premium AI Explainer are optional. Existing Prabhat/Madhur voices and rate control retained.
- Voice persona directs script generation; pitch/rate sent to Edge TTS. Word/phoneme accuracy and achieved WPM depend on provider and aligner.
- See [Natural Presenter Guide](NATURAL_PRESENTER_GUIDE.md) and [3.4 test report](IMPLEMENTATION_REPORT_3.4.md).

## 3.3 Rigged Mentor Edition
- New original approved 3D cartoon mentor default, using a textured closed upper-body mesh, nine skeletal joints and nine face morph targets.
- Independent jaw, mouth shape, face and upper-body animation; no GIF frame swaps in default mode.
- Native narration track: real timed synthesizer segments or optional audio-derived mouth cues, with existing Edge TTS word/audio fallback.
- 60% exact-by-frame scheduling retained, centered hook and finish, alternating sides. Original GIF, procedural 3D, and no-avatar modes remain optional.
- See [Rigged Mentor Guide](RIGGED_MENTOR_GUIDE.md) for assets, renderer, optional alignment configuration, and limitations.

## 3.2 Narration-Synced Presenter Edition
- Uses the supplied original 352×352, 12-frame animated coding presenter GIF (legacy option).
- Frame-accurate selection from the source animation; measured narration envelope and letter-timed mouth approximations choose open/closed poses.
- 60% default presenter presence (frame-rounded); automatic centered hook, alternating left/right middle placements and centered ending. Audio envelope sampled at 60 Hz; amplitude-ranked mouth poses with short smoothing and explicit silence/consonant closure. All 12 storyboard templates and original avatar modes remain.
- Source GIF and decoded frames are bundled in public/avatar/futuristic. No personal portrait assets are used.
- The GIF is 2D pre-rendered 3D artwork, not a rigged 3D model. Limited source poses and low source resolution mean mouth timing is approximate and full-body animation cannot be synthesized from it.

## 3.0 changes (retained)
- Original stylized 3D speaking presenter, with automatic/manual placement, approximate runtime presence, speech-driven mouth and gesture controls.
- Audio envelope extracted from decoded narration at 30 samples/second; word-boundary fallback when decoding fails. Production voice/caption integration remains Edge TTS.
- Preserves all 12 cinematic storyboards, optional no-avatar and legacy 2D modes.
- Includes measured-duration retry and warning instead of aborting a valid narration on duration mismatch.
- See [Avatar Guide](AVATAR_GUIDE.md) for implementation, configuration, preview rendering and deployment limitations.

## 2.1 changes (retained)
- Twelve new cinematic storyboard presets integrated into the scene planner, web style selector and renderer. See [Storyboard Guide](STORYBOARD_GUIDE.md) for the catalog and showcase render commands.
- Scene-specific motion, projected 3D labels, code reveals, simulated execution and chart visuals.

## 2.0 changes (retained)
- Native portrait/square/landscape layouts, 720p, 1080p/30 and 1080p/60 output.
- Three.js geometry, lights, frame-driven cameras, 3D graph links/data packets, code displays, chart bars, comparisons, AI core/orbit scenes. Two backends: GPU-backed React Three Fiber or deterministic Three.js SVG rendering (CPU). CPU is the cloud default for runner compatibility. Select **Legacy 2D** to use original visual templates.
- WordBoundary TTS audio offsets, speed-aware frame and playback rate, original generated music and scene cue sounds.
- AI plan with hook, camera, visual focus, payoff and SEO metadata; one bounded replan if measured duration substantially misses target. User-provided code is illustrative; no code is executed or benchmark verified by the generator.
- All web-submitted prompts use private Supabase object storage, keeping them out of workflow inputs. No silent API truncation. Model chunk summarization is lossy; exact original is retained in private storage.
- SRT, narration, storyboard, SEO, research source evidence, and export-validation JSON are stored privately in the Supabase video-metadata bucket by project ID. Optional GitHub artifact publication requires repository variable PUBLISH_METADATA_ARTIFACTS=true; do not enable it in a public repository for sensitive content.
- Export quality gate checks full decode, dimensions, FPS, codec, duration, non-detected black/frozen sections and audio activity. It is not a semantic/visual correctness guarantee.

## Before deployment
1. Create a new branch from current main. Copy/merge this source; remove previously tracked dependency directories using Git, never commit `node_modules`. Do not overwrite your remote blindly. The supplied ZIP intentionally omits installed dependencies.
2. Run `supabase/migrations/20261220_private_video_prompts.sql` in the Supabase SQL editor. Both the video-prompts and video-metadata object buckets must remain private. Existing `video_projects` and `videos` bucket remain in use.
3. Configure your existing Vercel variables: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY (check existing page), SUPABASE_SERVICE_ROLE_KEY, GITHUB_OWNER, GITHUB_REPO, GITHUB_PAT, STUDIO_USER, STUDIO_PASS, WEBHOOK_SECRET. Optional GITHUB_RENDER_REF sets workflow ref; default main.
4. GitHub Actions secrets: GEMINI_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, WEBHOOK_URL, WEBHOOK_SECRET. The server and worker must have matching webhook secrets. Never commit credentials.
5. Deploy the workflow and web settings together. For branch testing, configure GITHUB_RENDER_REF to the branch after the updated workflow exists on the default branch.
6. Run the regression workflow and manually trigger a short private test render; confirm voice quality, timing, video URL, metadata and final export. Then merge after review. The live credentials are not included and full cloud deployment has not been performed.

## Local tests
From source root:
```sh
python -m unittest discover -s worker/tests -v
python -m py_compile worker/*.py
cd worker/video-engine
npm ci
npm test
npx tsc --noEmit --jsx react-jsx --target ES2022 --module ESNext --moduleResolution bundler --resolveJsonModule --allowSyntheticDefaultImports --skipLibCheck src/index.ts
```
In apps/web: npm ci; npx tsc --noEmit. To build Next, provide the existing public environment variables and access to Google font downloads.

## Offline 3D visual demo
From the root, run `python worker/sound_design.py`; then from worker/video-engine:
```sh
npx remotion render src/index.ts ExplainerVideo out/mcp-demo.mp4 --props=examples/mcp-demo.json --codec=h264 --audio-codec=aac --pixel-format=yuv420p
npx remotion render src/index.ts ExplainerVideo out/code-demo.mp4 --props=examples/code-demo.json --codec=h264 --audio-codec=aac --pixel-format=yuv420p
```
These fixture clips have original generated background audio/SFX but no live voice narration; they test the visual engine without remote services. For the GPU backend, set `render_backend` to `webgl` in the plan and use `--gl=angle` on an environment with WebGL2 support.
The renderer also retains `legacy-2d`. All new scenes are deterministic with frame-based time, not wall-clock time.

## Limitations
- Gemini has not been called with your API key. Model-specific schema support and factual accuracy need live verification. The planner uses an optional Gemini Google Search grounding request (default on) with a topic excerpt; only returned grounding sources are recorded. It prefers official documentation but does not guarantee sources are official or facts are accurate. Set RESEARCH_ENABLED=false to disable the extra request.
- Speech boundary generation was implemented with the Edge TTS WordBoundary API. Real Indian male audio depends on service access. Please review technical pronunciations.
- Large prompts supported up to 100,000 words and 4 MB, with model summarization for context. Storage retention is under your control; clean private prompt objects after you no longer need retries. The web host must allow request bodies of this size.
- The duration gate is tolerant (± max(5 seconds, 25% target)). Exact timing requires a more aggressive script fitter. No promise of viral performance.
- Quality gate blocks faulty output instead of claiming success. It does not automatically reconstruct scenes based on image-model feedback; inspect the sample and regenerate/revise prompts as needed.
