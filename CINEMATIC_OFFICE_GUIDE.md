# 3.11.0 · Cinematic Office & Bug Chase

## Select the combined universe
In Video configuration, select a non-Legacy 2D storyboard. Open **Universe Style Engine → Interactive Tech Adventure → Tech Detective × Bug Hunter · Cinematic 3D**. This uses the existing combined universe ID so saved configurations remain valid. The previous procedural look is selectable as **Tech Detective × Bug Hunter (Classic 2.5D)**.

For a full action sequence, choose the Immersive presenter in the 3D Avatar Presenter settings, turn walking and gestures on, set presence to 100%, and keep scene switching enabled. Cinematic camera and grounding are recommended. Presence below 100% reserves available frames for the fix and hunt first, but can shorten those actions; narration remains synchronized. Turning off gestures disables the hand capture. With other presenter styles, the bug animation still appears without the articulated hand capture.

The full visual arc is HOOK → INVESTIGATE → HUNT → FIX → RESOLVE. Select at least five scenes when feasible. A three-scene plan can use hook, hunt, fix; shorter stories may not show all stages. The visual phase planner does not modify your narration, real code or teaching claims. Visual-only demo: A simulated bug illustrates SOQL-in-loop and its fix.

## Select a standalone office
Open **Universe Style Engine → Cinematic Office Rooms**:
- **Neon Detective Office** — colored night lighting, evidence board, code workstations and skyline.
- **Sunlit Startup Studio** — daylight, teal workstations, orange seating and indoor plants.
- **Cyber Command Office** — blue/magenta room, monitoring wall and technical desks.

All three are independent environments. Use them with the existing storyboard templates. The chase choreography is enabled by the combined adventure preset, not by selecting a standalone room.

## Render the bundled example
From `worker/video-engine` (with Node/npm and installed dependencies):
```sh
npm ci
npx remotion browser ensure
npx remotion render src/index.ts ExplainerVideo out/cinematic-chase.mp4 --props=examples/detective-bug-hunter-3d-demo.json --codec=h264 --pixel-format=yuv420p --gl=angle
```
This deterministic local sample renders 330 frames at 30 fps, 720×1280. Audio is intentionally absent; production uses the existing narration and synchronization pipeline.

## Asset regeneration and implementation boundary
The six native portrait and landscape room plates and eight RGBA animated bug frames are bundled. To regenerate from original geometry and materials with Blender (Cycles/CPU) and optional FFmpeg:
```sh
blender -b -t 8 -P tools/render_office_assets.py
cp worker/video-engine/public/universe/office3d/*.png apps/web/public/universe/office3d/
```
The renderer composites pre-rendered, physically lit 3D office plates and articulated 3D bug sprites with the existing textured full-body presenter rig, using deterministic projected joint coordinates for palm attachment. This gives software rendering compatibility without requiring WebGL. It is not a live volumetric office, physics-based IK, or a newly built fully volumetric presenter. The office rooms are stylized, not photographic interiors. The original face rig, narration and wardrobe features are retained.

## Office expansion (same version 3.11.0)
Eight additional selectable office variants use the original rendered room plates with themed color grading and display compositions. They are not eight newly modeled rooms. Automatic and Hybrid modes include their topic keywords; the default Colorful Hybrid remains unchanged. Regenerate variants after regenerating the original plates with `python tools/expand_office_assets.py` (Pillow required). Existing presenter blocking and chase behavior are unchanged.
