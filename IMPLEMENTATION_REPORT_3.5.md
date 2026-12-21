# Face Anchor Hotfix (3.5)

User video inspection: the previous mouth patch altered skin beneath the nose, and torso/head gestures were too subtle. Hindi subtitle glyphs appeared as missing-character squares.

Changes:
- mentor.ts and Presenter.tsx: composite the original illustrated mouth textures in fixed UV coordinates (217,145,78,48), suppress patch alpha above y=153, feather to y=158. The entire face and mouth then undergo the same mesh deformation. The independent screen-space mouth overlay is removed.
- build_mentor_rig.py: protect facial vertices above the nose boundary from jaw, wide, round, press, smile and bite morphs; regenerate mesh data and GLB. Eye and brow controls remain independent. Keep the same approved character.
- Phrase pulses use smoothstep; head, shoulders and torso move more visibly; elbow/wrist angles point outward rather than curling into the torso. Individual fingers are not independently rigged.
- rasterize_mentor.py shares the fixed UV mask and skinning geometry in the offline sample.
- Cloud workflow installs fonts-noto-core and verifies Noto Sans Devanagari registration. Live GitHub Actions not run.

Validation:
- 40 JavaScript tests, including nose landmark invariance and gesture displacement; 25 Python tests using offline provider import substitutes.
- Separate offline pixel-mask test verifies all eight textures preserve the nose and upper face within 1 level of 8-bit premultiplied rounding. 
- Web and engine TypeScript type checks pass; Python compiles.
- Sample uses actual Flite English narration with 86 synthesized speech segments; 1080x1920, H.264/AAC, 30 FPS, 304 frames, 10.133 s; 182/304 avatar frames.
- Live Edge TTS, Hindi voice alignment, browser Remotion render, and cloud deployment not tested. Sample uses the offline rasterizer with shared geometry, not a full anatomical model. The eight texture poses still have discrete transitions and the original character is a frontal relief rig, so full human-like facial and finger motion is not guaranteed.

Deployment: back up and replace the previous project source with the extracted edition, preserving local environment configuration and Git history. Run the standard application/worker dependency installation, commit code and push, redeploy Vercel, generate a new video. Existing MP4 exports do not change automatically.
