# AI Explainer Studio 3.9 — Immersive Presenter
## Use the new presenter
1. Select Video configuration → Universe Style Engine → Colorful Hybrid (or any specific world).
2. In 3D Avatar Presenter, choose **Immersive full-body tech mentor** (default).
3. Select **Adaptive — match the universe** (default). Fixed signature, casual and smart palettes are also available.
4. Enable **Walk into position**, **Presenter movements**, **Speech-driven facial animation** and **Cinematic presenter camera**. The universe camera master switch can disable the new coordinated move; grounding controls the shoe shadow.
5. Select Auto placement and the screen presence percentage as usual. Full-body Auto keeps the mentor on one side of the technical stage for a readable scene, including hook and ending. Manual right places the technical display on the left.
6. Existing original rigged, GIF, cartoon instructor and no-avatar styles remain selectable. Legacy 2D uses its original renderer.

## Adaptive wardrobe
| Environment | Jacket palette | Trousers and footwear |
|---|---|---|
| Cloud Candy City | Sky blue | Denim / teal-white sneakers |
| Tropical Tech Island | Emerald teal | Tan chinos / dark sneakers |
| Rainbow Data Factory | Berry | Dark / white sneakers |
| Solar Circuit Desert | Terracotta | Tan chinos / dark sneakers |
| Crystal Code Cavern | Violet | Dark / white sneakers |
| Holographic Aquarium | Ocean teal | Denim / teal-white sneakers |
| Neon Arcade Lab | Purple | Dark / white sneakers |
| Pixel Adventure World | Moss | Tan chinos / dark sneakers |
| Startup Sky Garden | Garden teal | Tan chinos / dark sneakers |
| Retro Computer Museum | Rust | Tan chinos / dark sneakers |
| Origami Data Planet | Rose | Dark / white sneakers |
| Space Carnival | Cosmic violet | Denim / teal-white sneakers |

Classic worlds without explicit wardrobe mapping retain the signature navy palette. Wardrobe changes take place at scene boundaries. The same approved character head, glasses, torso silhouette and speech atlas are retained.

## Reproduce the MP4
From the project's `worker/video-engine` directory with Node and Chromium installed:
```sh
npm ci
npx remotion render src/index.ts ExplainerVideo out/immersive-demo.mp4 --props=examples/immersive-presenter-showcase.json --codec=h264 --pixel-format=yuv420p --gl=angle
```
The showcase covers four worlds, 12 seconds, 1080 by 1920 at 30fps. Includes background music and scene cues rather than narration. For normal jobs, the existing Edge TTS audio envelope and phoneme alignment feed the same original face rig. Hosted TTS requires the existing external configuration.

## What the animation is
The presenter is an illustrated 2.5D, front-facing composite with the existing upper-body skeletal mesh, new leg sprite deformation and frame-driven foot anchors. It is not a physically navigable 3D avatar or a room-scale mocap system, nor does it physically grasp props. Gestures direct attention to an actual stage marker, with a synchronized halo. A coherent, eased 2D camera crop/pan and background motion provide cinematic framing without generating new camera angles from a 3D environment.
