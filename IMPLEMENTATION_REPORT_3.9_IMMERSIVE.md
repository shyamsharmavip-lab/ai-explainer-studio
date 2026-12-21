# 3.9 Immersive Presenter Edition — implementation report
## Scope
Upgrades the actual 3.8 source archive, not a separate prototype. No changes to the 30-world background catalog, old presenter styles, legacy 2D renderer, original facial assets, prompt size limits, project storage or voice provider selection.

## Changes
- `worker/video-engine/src/avatar/immersive.ts`: wardrobe mapping, deterministic anchored two-step walk with alternating leg lift and torso bob, stage-directed gesture cues, safe full-body layout and coordinated eased camera.
- `ImmersivePresenter.tsx`: composited original skeletal torso and face with three original generated lower-body textures under `public/avatar/immersive/`; pixel-masked jacket tinting preserves skin, eyes and mouth; matching waist proportions, independent leg deformation, shoe-level shadow.
- `StoryboardScene.tsx`: technical content and presenter share a single transform with the environment; headline and subtitles/captions are not moved. Gesture pulse highlights the first projected stage marker. Foreground layout reserves side-by-side space for presenter and technical graphics.
- Portal, job API and dispatch validate and forward new outfit, walking and camera settings; pipeline defaults to immersive/adaptive and preserves original speech/viseme extraction for both immersive and rigged modes.
- `examples/immersive-presenter-showcase.json` recreates the actual four-world motion/wardrobe MP4. The previous 3.8 sample MP4 is not duplicated here; the previous release remains a separate archive.

## Regression verification
- 34 Python tests passed, including mocked provider pipeline, private prompt handling, avatar settings propagation and existing universe coverage.
- 50 JavaScript tests passed, including all twelve wardrobe mapping/assets, walk timing and contact invariants, gestures and unchanged speech mouth pose, camera bounds/switches, and the previous 45 tests.
- Engine and portal TypeScript checks passed.
- Re-rendered the 12-second portrait showcase using the actual Remotion composition after checking and fixing the waist seam and foot-shadow alignment.

## Boundaries
This is a 2.5D illustrated character with existing upper-body bone animation and deformed leg textures. It does not provide a full 3D scene, dynamically occluding props, true optical camera orbit, true cloth physics or motion capture. Adaptive wardrobes vary colors of the approved jacket shape and use three lower-body art variants. The offline showcase has music/cues, not speech; existing speech/face logic is tested but no live external TTS, Gemini, Supabase or GitHub Actions deployment was performed. Full-body presentation only applies to the supported storyboard families as before. Short scenes automatically shorten the walk. The user has not requested in-place deployment, so this is a versioned source ZIP.

- Demo verified by ffprobe: H.264 1080×1920, 30fps, 360 frames, 12 seconds; AAC. Complete FFmpeg decode passed. Seven extracted frames were inspected, including the walking entry and all four environments.
