# AI Explainer Studio 3.7 — Cinematic Universe Edition

## Base
Updated the user's saved 3.6 Smooth Presenter ZIP, version 1. The original archive remains unchanged. All original avatar assets, motion templates, audio logic, existing app components, scripts and CI workflow files were retained.

## Implemented
- 18 individually drawn animated environment presets (plus off, auto and hybrid). Each uses layered perspective geometry, palette-specific atmosphere, motion, particles and readability gradients.
- Default matches the selected configuration: Glassmorphism; cinematic lighting; dynamic motion; 45% effects; portal transition; all five environment controls enabled.
- Added front-end universe selector, responsive preview, intensity, lighting, motion, transition and advanced switches. Background and storyboard choices are independent; legacy 2D is intentionally unaffected.
- Job API sanitizes config and dispatches via existing config_json; Python validates the payload and attaches concrete styles to each scene. Manual style remains fixed; topic-level selection and scene-level semantic-keyword selection support continuity.
- New production background layer in both existing cinematic/Storyboard Remotion branches, with absolute-time motion and background-only transitions. Camera switch provides fixed camera position without freezing technical object animation.
- Presenter ambient grounding/shadow layer; the existing 3.6 facial animation code and rig are unchanged.
- No new service credentials, migration, image downloads or dependencies.
- The same renderer and catalog are mirrored to the web for accurate static previews; parity test prevents accidental drift.

## Verification
| Check | Result |
|---|---|
| Full Python unit + mocked worker integration suite | 32 passed |
| Full JavaScript geometry, presenter, and universe suite | 43 passed |
| Video-engine TS compilation | Passed |
| Web TS compilation | Passed |
| Python compile | Passed |
| All 18 backgrounds across portrait, landscape, square and 4:5 | Deterministic SVG output checks passed |
| Actual Remotion MP4 export | 1080 × 1920, 30 FPS, 180 frames, 6.0 seconds, H.264 |
| Full FFmpeg decode | Passed |
| Review of actual frames | Reviewed at 1.1s, 3.1s, 5.2s; presenter, diagram, headline and captions visible |

The local environment's default Chromium executable was missing. A temporary Chromium build and loopback-only interface compatibility fallback allowed the real Remotion render; neither workaround is a production source change or package dependency. No production GitHub/Vercel deployment or credentialed TTS request was performed. The included demo is silent and uses manually authored shots and timed captions; the original narrator/viseme pipeline remains intact and is covered by regression tests. Full end-to-end cloud generation with live Gemini, Edge TTS, storage and webhook credentials should be validated after deployment.

## Known boundaries
Backgrounds are stylized procedural 2.5D environments, not photorealistic meshes. Automatic selection is deterministic keyword scoring, not a new AI model. Existing presenter is a torso rig; grounding adds ambient illumination and a soft shadow, not full body locomotion or physical collision. Background transitions use portal rings/zoom/dissolve and particles; they do not replace technical foreground animation. The sample demonstrates three environments, not full video exports for all 18. Existing 30/60 FPS and aspect ratio paths are unchanged; this release rendered and decoded the portrait 30 FPS example.

See UNIVERSE_GUIDE.md for use and installation. New evidence is under test-evidence/3.7; inherited 3.6 evidence remains in its original location.
