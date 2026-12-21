# Futuristic Coding Presenter
The user-supplied GIF is available as a legacy avatar in the web interface and cloud worker. It is bundled unmodified together with 12 decoded frames. Runtime chooses a frame deterministically based on scene time, decoded narration envelope sampled at 60 Hz, word timing, mouth aperture, and the gesture and lip-sync switches. If both are off it holds frame 0. When lip-sync is on, speech uses mouth-open source poses; silence and closure use mouth-closed source poses. The original square artwork stays intact with rounded corners.
 
This is an animated image, not a fully rigged model. No new poses can be created from the source, and the mouth and hands are baked together; there may be pose jumps. Frame-based matching is not phoneme-accurate. The GIF has 352×352 source resolution and no embedded speech. Production uses the existing synthesized narration and captions. Original procedural 3D cartoon and no-avatar modes remain available. The old personal photo and GLB are absent. 

For the sample, install Node dependencies and use FFmpeg with Flite and librsvg:
```sh
cd worker/video-engine
python examples/create_avatar_showcases.py
python examples/export_avatar_showcase.py examples/futuristic-sync-presenter.json out/futuristic-sync.mp4
```
The offline sample uses English Flite narration, not live Edge TTS. No cloud deployment was performed.
