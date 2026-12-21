# Avatar Cinematic Edition — 3.0
## Configuration
Advanced Settings → 3D Avatar Presenter. Defaults: stylized 3D, automatic position, 50% presence, lip-sync enabled, gestures enabled. The character is an original procedural mesh, not an external avatar service. "Presence" is approximate fraction of runtime, using whole shots in order to avoid destabilizing a composition mid-shot. Short videos with only one scene can be all-avatar or avatar-free. Legacy 2D and pre-3.0 stored manifests retain their original visuals. Select No avatar to obtain full-screen storyboards.

Automatic layout: bug and other non-dense hooks = centered presenter opening with storyboard below; dense chart/architecture/database/comparison/execution = lower-left corner and full-width visual above; data-flow, macro and AI tool scenes = right presenter even for a hook; other templates alternate sides. Landscape reserves a separate side panel for presenter and stage. The camera, gestures, blink, gaze and jaw/lip shapes are deterministic per frame, not a video or externally generated face.

## Speech
The production worker decodes synthesized narration using FFmpeg, measures amplitude at 30 Hz and stores a compact per-scene envelope. Frame timestamps are mapped to source audio time using configured video playback speed. Word timing supplies approximate vowel-shape selection and fallback when audio-envelope extraction fails. Mouth stops in silence and when lip-sync is disabled. This is speech-intensity-driven animation, not phoneme-accurate lip-sync or facial motion capture. Gestures use procedural pointing and head movement, rather than semantic motion capture. No paid avatar provider required.

## Duration patch
The actual measured audio duration guides one bounded script retry with an adjusted word budget. After retry a mismatch is recorded as metadata and rendering proceeds with complete audio and synchronized captions. Duration is a flexible target, not an exact time guarantee.

## Deployment
Merge this source into a new Git branch. Keep your current .env files, Vercel/GitHub credentials and Supabase configuration. If the 2.1 bucket migration was already applied, no additional database migration is needed. Keep video-prompts and video-metadata private. Do not commit installed/generated dependencies or downloaded archives/videos. Deploy the matching UI and worker together, then test a new short cloud render before merging. If the git push previously timed out, this source ZIP contains no node_modules or MP4 samples; sample MP4s are delivered separately. The UI uses existing workflow config_json inputs; no additional secrets.

## Sample manifests
From worker/video-engine after npm ci, run `python examples/create_avatar_showcases.py` (requires FFmpeg with Flite filter). The generated manifests use an offline English voice, estimated caption boundaries and actual decoded audio envelopes. Production Edge TTS is not used in this demo.
Normal production preview: `npx remotion render src/index.ts ExplainerVideo out/avatar-technical.mp4 --props=examples/avatar-technical-presenter.json --codec=h264 --audio-codec=aac --pixel-format=yuv420p`.
The delivered sample files were instead rendered using `node examples/render_avatar_showcase.mjs examples/avatar-technical-presenter.json out/preview-frames` and FFmpeg/librsvg; this alternate test harness uses the same Three.js geometry, avatar placement and timing logic, but reconstructs text/overlay layout separately. It is intentionally not the production render CLI. Browser-based Remotion and live Edge TTS require a deployment validation.

Reproduce the browser-independent MP4 (requires FFmpeg with librsvg and Flite):

```sh
python examples/create_avatar_showcases.py
python examples/export_avatar_showcase.py examples/avatar-technical-presenter.json out/avatar-technical.mp4
python examples/export_avatar_showcase.py examples/avatar-agentic-presenter.json out/avatar-agentic.mp4
```
