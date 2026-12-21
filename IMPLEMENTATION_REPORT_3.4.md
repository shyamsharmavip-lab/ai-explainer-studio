# 3.4 Natural Presenter – verification

- 25 Python regression tests passed using offline provider import substitutes; 38 JavaScript regression tests passed. Total 63 tests.
- Web and video-engine TypeScript checks passed; worker Python compilation passed.
- All 12 template regression fixtures retained. Existing duration warning/retry, Supabase private prompt handling, rendering modes and previous avatar choices retained.
- Added timed mouth atlas, closure/silence, gesture alternation, profile dispatch and profile metadata tests.
- Actual sample: 1080 × 1920, 30 FPS, 304 frames, 10.133 s, H.264 video + AAC audio; 86 local speech segments. Presenter visible 182/304 frames, 59.87%, in hook/left/right/ending windows.
- Sample was rendered locally using the deterministic SVG/software rasterizer shared pose commands; actual Flite English speech, not Indian Edge TTS. Spot-checked rendered frames for mouth registration and visual layout.
- Live Gemini, Edge TTS, optional Rhubarb and GitHub Actions/Vercel deployment were not executed; cloud credentials/network unavailable. Voice persona quality and Hinglish phoneme precision are not verified. This is not a photorealistic or fully anatomical face rig.
- Evidence files in test-evidence include offline test results and export metadata.
