# Colorful Universe Collection — release 3.8

## Installation
1. Back up your current source and project-level deployment environment settings. Extract the 3.8 archive.
2. Update your existing GitHub repository from the extracted source tree and redeploy the matching web application and worker revision. Keep your current Supabase and GitHub/Vercel secrets outside the source archive.
3. No database migration or additional external image service is required. Keep the local WebP files under both `worker/video-engine/public/universe/colorful/` and `apps/web/public/universe/colorful/`. The matching catalogs and visual helpers must remain in sync.
4. Open **Video configuration → Universe Style Engine**. The default for new jobs is **Colorful Hybrid (12 worlds)**. Use **Browse colorful worlds** to see/select a specific preset. Choose your foreground storyboard separately as before.
5. Set original style if preferred. Existing explicit 3.7 style IDs and legacy 2D mode continue to work. Older render manifests without universe configuration remain unchanged.

## Modes
- **Colorful Hybrid:** scene-by-scene keyword matching against just the 12 colorful worlds. Use the scene-switching toggle to hold one selected topic-level world.
- **Colorful Automatic:** selects one of the 12 colorful worlds for the entire topic.
- **AI Automatic / Hybrid Multi-Universe:** can select from all 30 worlds.
- **Fixed styles:** no surprise switching. Pick any one of the 30 backgrounds.
- **Original background:** 3.6 appearance; legacy 2D is unchanged.

## The 12 new presets

| World | Suitable topics |
|---|---|
| Cloud Candy City | Salesforce, cloud infrastructure |
| Tropical Tech Island | Networking and integration |
| Rainbow Data Factory | Bulkification, automation, Flow |
| Solar Circuit Desert | Logic, algorithms, conditions |
| Crystal Code Cavern | Code review and debugging |
| Holographic Aquarium | Data flow, analytics, visualization |
| Neon Arcade Lab | Technical interview challenges |
| Pixel Adventure World | Beginner programming, loops |
| Startup Sky Garden | Agentforce, AI productivity |
| Retro Computer Museum | Computing history and fundamentals |
| Origami Data Planet | Database and data models |
| Space Carnival | MCP and agent orchestration |

## Visual model
Each original image plate is extracted from a generated technology-world atlas, without any baked presenter, diagram, heading, logo or caption. The actual avatar, 3D technical objects, code, text and audio remain separate. Frame-based bounded overscan/camera drift, palette-specific particles, saturation/lighting control, and transitions animate each background. Targeted top/bottom gradient scrims and foreground-local contrast maintain readability instead of darkening the entire plate.

Images are portrait source plates (466×832 px per world in this release); rendering scales them to the requested composition size. For wide or square exports, the engine crops to the central region; user-configurable output formats remain unchanged. This is stylized 2.5D image-plane motion, not a fully navigable polygonal environment; depicted static structures are not independently rigged, and the existing presenter continues as a torso character.

## Render the included showcase
From repository root, generate original audio assets if needed:
```bash
python worker/sound_design.py
cd worker/video-engine
npm ci
npx remotion render src/index.ts ExplainerVideo out/colorful-universe-showcase.mp4 --props=examples/colorful-universe-showcase.json --codec=h264 --audio-codec=aac --pixel-format=yuv420p --gl=angle
```
The showcase intentionally demonstrates every world with two seconds per environment, the real rigged presenter, and technical meshes. It uses procedural original ambience/cues, not live voice narration. The production narration and timing pipeline is still present.

## Regression checks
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
