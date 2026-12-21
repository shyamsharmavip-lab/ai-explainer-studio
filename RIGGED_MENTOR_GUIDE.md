# Version 3.3 — original rigged tech mentor
## Engine
The approved original fictional character art is the front texture, not a personal photograph. The mesh has 491 front vertices / 823 front triangles plus a sealed back shell. The front and rear are skinned to nine joints: Torso, Head, Jaw, bilateral UpperArm, Forearm and Hand. Nine morph targets: jawOpen, mouthWide, mouthRound, lipPress, blinkLeft, blinkRight, smile, browRaise, lowerLipBite. Standard glTF 2.0 binary with embedded texture at worker/video-engine/public/avatar/rigged/mentor.glb. Blender import and actual vertex deformation tested. The model is an upper-body, frontal textured relief with a closed generic navy back; not a fully sculpted 360-degree character. Hands have wrist joints, not individual articulated fingers. Intended for front-facing teaching poses and subtle rotations.

Production computes weighted 3D skeletal matrices and morph deformation from the matching rig JSON, then projects and draws the front texture triangles on a 2D canvas. It does not load the GLB at runtime. Offline sample uses an independent Pillow triangle rasterizer with the same shared draw commands, storyboard geometry and audio. This avoids GPU requirements, whole-frame GIF swapping and repeated texture decoding. The mouth interior is a small independent procedural layer, not detailed modeled dentition.

## Narration
The manifest accepts timed viseme/phone segments as startFrame/endFrame/phone, scaled to the video playback rate. Exact synthesizer segment timing is available in the local English Flite example (86 segments). The engine blends adjacent shapes and uses decoded RMS amplitude, closes on silences/bilabials and uses independent mouth shapes.
Production Edge TTS provides word boundaries; it does not supply native phoneme timing here. The default worker uses real 60Hz decoded audio and word-time fallback; precise phoneme alignment is NOT guaranteed. Optional Rhubarb audio recognizer produces timed mouth cues from synthesized narration. Install the binary on PATH or set RHUBARB_PATH; hosted GitHub Actions can optionally set repository variables RHUBARB_URL (official Linux ZIP release URL) and RHUBARB_SHA256 (verified SHA-256 of that exact release). The workflow validates checksum before extraction, uses phonetic recognition for Hinglish, and falls back to word/audio if unavailable. No external API, credentials or automatic dependency installation is required by default. The optional executable was not available in this environment; the cue parser and fallback were unit-tested, not live Rhubarb recognition.
Official Rhubarb instructions: https://github.com/DanielSWolf/rhubarb-lip-sync/blob/master/README.adoc

## Demo reproduction
After npm ci in worker/video-engine, install Pillow for the offline reference renderer and libflite + libflite_cmu_us_rms (Linux; FFmpeg with WAV/AAC support and librsvg). From worker/video-engine:
```sh
python examples/create_mentor_showcase.py
python examples/export_avatar_showcase.py examples/mentor-presenter.json out/mentor.mp4
npm test
```
The included demo is English offline Flite, actual segment timings, estimated caption words. Live Hinglish voice settings and existing duration hotfix are preserved but not end-to-end tested here. Use the rig editor GLB in Blender to inspect or customize it. Full production browser/Remotion rendering and optional aligner recognition should be tested on a private staging job.

Auto presenter placement uses the 3.2 frame-budget scheduler: 60% default, hook/left/right/ending if enough eligible shots; configurable/manual override. Legacy GIF/procedural and no-avatar remain available. Short plans or mixed unsupported legacy scenes may not show every placement or attain the target.
