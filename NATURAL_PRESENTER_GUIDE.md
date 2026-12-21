# Natural Presenter 3.4

In Advanced settings choose Rigged Mentor, Auto placement, 60% presence, lip-sync and gestures on. Choose Indian Tech Mentor, Prabhat for mostly English Hinglish or Madhur for Hindi-heavy scripts, and voice speed 1.00x. Voice language remains Hinglish by default.

| Profile | Planner WPM target | Pitch offset |
|---|---:|---:|
| Indian Tech Mentor | 155 | -3 Hz |
| Energetic Tech Creator | 165 | +1 Hz |
| Premium AI Explainer | 145 | -5 Hz |

Each profile sends direction to the script planner. Edge TTS receives the selected neural voice, pitch and rate; it does not receive a free-form acting prompt or guarantee emotional delivery, voice age, or exact WPM. The voice remains stable within each accepted video. If the provider returns a different voice after scene one, the worker fails rather than changing persona mid-video.

## Facial animation
The approved character, existing nine-joint upper-body rig and nine facial morph targets are preserved. Eight local, registered mouth textures use real illustrated lip and tooth shading instead of a drawn dark cavity. Pose selection uses timed segments where available and speech-energy/word fallback otherwise. The patch follows the moving face and is feathered; silence restores the original face. Facial deformation is deliberately restrained to prevent excessive jaw and cheek stretching. This remains a frontal texture-projected rig, not a full anatomical facial sculpt or finger rig; discrete mouth textures may occasionally be noticeable at phoneme changes.

Optional Rhubarb audio cue extraction remains supported (see RIGGED_MENTOR_GUIDE.md). This is a mouth-cue recognizer, not a verified Hindi/English phoneme aligner. Without it the word/audio fallback is approximate.

## Motion
Hands alternate on selected phrase starts; hook and closing use open gestures. The head, brows, smile and irregular blink track operate independently of lip synchronization. Hands are articulated at wrists, not individual fingers. Gestures and lip-sync have separate toggles. Placement uses the existing frame-rounded 60% budget.

## Local demonstration
In worker/video-engine, run npm ci; then python examples/create_mentor_showcase.py and python examples/export_avatar_showcase.py examples/mentor-presenter.json out/mentor-natural.mp4. Local demo requires FFmpeg, Flite RMS libraries, Pillow, NumPy and the pre-existing SVG rasterization dependencies. The source generates actual locally synthesized English narration with exact Flite segment timings; caption word timings are estimated in this offline fixture. The cloud path is still Remotion and Edge TTS; the demo is a software-rendered preview using shared pose and geometry code, not a live cloud job.
