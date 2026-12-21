# 3.2 — Narration synchronization and exact frame presence

## Changes
- Default presence increased to 60% across web/API/worker/runtime. Slider remains configurable.
- Frame-budget scheduler reserves opening and closing and chooses up to two distributed intermediate sections, adding eligible scenes if more capacity is needed. First appearance centered hook, middle appearances alternate left and right, final centered ending. Manual placement overrides. Very short plans may not have all four roles; legacy/non-storyboard capacity limits the percentage. Whole-frame rounding; no synthetic extra duration. A layout cut occurs when the presenter enters or leaves a scene.
- Production and offline renderer use the same presence windows and frame selection. Existing user-supplied GIF is preserved unmodified; no photo portrait.
- Real decoded narration sampled at 60Hz rather than 30Hz; frame-time lookup uses playback rate and actual production TTS word boundaries. Neighboring amplitude samples smooth mouth-aperture choice, zero energy and closed consonants select closed poses, silent fallback respects word boundaries. Gesture motion is a secondary cue.
- GIF only offers 12 source poses with baked mouth and hands. This remains approximate (not phoneme-level, articulatable lips, or true 3D). Rapid changes may cause pose jumps. Existing Hinglish Edge TTS configuration unchanged.
- All 12 storyboard templates, other avatar styles, duration hotfix, aspect ratios, speed and storage retained.

## Offline verification
21 Python (provider import stubs + mocked calls), 31 JavaScript tests, web/video TypeScript checks passed. Both source rig and live cloud services remain untouched; full production Remotion/Edge TTS render not tested here. Sample uses English offline Flite speech, actual decoded envelope, estimated word times. Render output uses the shared avatar and scene geometry through standalone SVG/FFmpeg.

Sample: 509 frames at 30 fps; 305 frames contain avatar (59.92%, nearest whole frame to 60%). Scene windows: hook 0–73, left 0–80, right 0–75, ending 49–122 (local frame numbers inclusive). Native 1080×1920.
