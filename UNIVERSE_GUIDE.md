# Universe Style Engine • 3.7

## Apply the upgrade
1. Keep a backup of your 3.6 source and its environment variables. Extract the 3.7 ZIP.
2. Replace/update the matching source files in your existing `ai-explainer-studio` GitHub repository. Keep your deployment environment secrets and Supabase migration. Do not commit credentials.
3. Commit the full source update, including the new `worker/universe.py`, renderer modules, mirrored web catalog, controls, tests and updated examples. Deploy your web app from the same revision and let the existing GitHub Actions render workflow use that revision.
4. Open Video configuration → Universe Style Engine. Choose a storyboard and a background independently. The UI defaults to the Glassmorphism configuration you selected.
5. Generate a 15-second sample first. Select Original background if you want to compare against the old appearance. Legacy 2D always uses its original renderer.

No new database migration, API key, network image service, or workflow input is required. Universe configuration travels as JSON through the existing config_json dispatch field.

## Presets
- **Glassmorphism**: clean, cinematic, frosted architectural panels. Recommended with the existing rigged presenter.
- **AI Automatic**: deterministic topic/keyword scoring picks a consistent environment for the full video.
- **Hybrid Multi-Universe**: scores each scene's headline, narration, visual focus and storyboard hint. Low-confidence scenes retain the previous environment. Turn scene switching off to hold one style throughout.
- **Original background**: use the 3.6 backdrop. Legacy plans without any universe settings also retain their previous appearance.
- All 18 explicit styles can be selected manually. Fixed styles do not switch unexpectedly.
- Cinematic, Neon, Realistic, Minimal and Automatic lighting; Subtle, Dynamic, Immersive and Static motion; 0–100% effects intensity; portal, zoom, particle, dissolve, automatic and cut transitions; camera, atmospheric effects, particles, presenter grounding and scene switching toggles.
- Background time is based on absolute composition frames so scenes with a shared universe do not reset their ambient motion.
- Transition effects affect the background only. They never interrupt narration, technical animation, captions or presenter timing.

## Renderer design and limitations
The environment renderer uses deterministic SVG perspective geometry, atmospheric gradients, depth layers, moving particles and frame-driven parallax. Existing foreground Three.js technical worlds and the rigged presenter continue to use their own renderers. This is a stylized 2.5D environment system, not a photorealistic 3D world or an engine capable of physically walking a full-body character through a scene. Presenter grounding is an ambient light/contact-shadow treatment for the existing torso rig. The visual choices run locally without an external asset service.

## Run tests
From repository root:
```bash
python -m pip install -r worker/requirements.txt
python -m unittest discover -s worker/tests -v
python -m py_compile worker/*.py
cd worker/video-engine
npm ci
npm test
npx tsc --noEmit --jsx react-jsx --target ES2022 --module ESNext --moduleResolution bundler --resolveJsonModule --allowSyntheticDefaultImports --skipLibCheck src/index.ts
cd ../../apps/web
npm ci
npx tsc --noEmit
```

## Render the included visual demo
From `worker/video-engine`:
```bash
npx remotion render src/index.ts ExplainerVideo out/universe-demo.mp4 --props=examples/universe-oauth-demo.json --codec=h264 --pixel-format=yuv420p --gl=angle
```
The sample is intentionally silent: the captions are pre-timed visual fixture data, not a live TTS response. It demonstrates three explicitly authored universe shots. The fixed Glassmorphism fixture is `examples/universe-glassmorphism-demo.json`. The real worker still generates scene narration, word timing and speech envelope from its existing voice pipeline.
