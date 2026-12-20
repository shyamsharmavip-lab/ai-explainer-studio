# AI Explainer Studio 2.1 — Cinematic storyboard pack

The 12 new templates are implemented in the existing Remotion renderer, not a separate application. The visual style menu and Gemini planning schema use the same identifiers; the worker normalizes obsolete template names and writes the selected storyboard version in the metadata. For an explicitly selected style, it chooses at least one compatible scene when source data permits. If it cannot, it records a warning rather than inventing data.

## Scene catalog

| Template | Visual sequence | Suitable content |
|---|---|---|
| Bug Explosion | Broken terminal, error cross, expanding fragments | Debugging hook |
| Floating Code Studio | Layered depth terminals, animated typing and highlighted line | Code tutorial |
| Exploded Architecture | Vertically separated 3D layers | System architecture |
| Data Flow Journey | Different service meshes and directional packets | API/MCP calls |
| Chaos to Clarity | Scattered blocks reorganize into a regular structure | Refactor |
| Live Execution | 3D terminal and staged execution indicators | Illustrative tests |
| AI Agent Universe | Processor with real orbiting 3D tool meshes | Agents/connectors |
| Technical Showdown | Two contrasting systems and side-by-side outcomes | Compare approaches |
| Macro Discovery | Zoom into a processor with focus rings | Key line/concept |
| Database Universe | Stacked cylinder entities and directed relationships | Data model |
| Performance Analytics | Growing 3D chart bars and projected labels | Measurable comparison |
| Developer Walkthrough | 3D workstation, keyboard, terminal and server | Practical workflow |

All visuals are original procedural geometry, not stock photos or generated footage. The CPU backend projects the exact Three.js scene into SVG per frame, making 3D geometry renderable without WebGL. A WebGL path is present but requires production testing. Use the existing Legacy 2D option for compatibility; older cinematic scene IDs are still rendered by the 2.0 implementation when explicitly present in stored manifests.

## How to use
1. Choose **AI Automatic** to let Gemini select storyboards by scene, or select one of the twelve styles as a preferred template.
2. Provide your script or topic. Include technically correct short code, nodes/edges, or chart values when appropriate. Keep code to four short lines per shot and nodes to 2–4; split a long sequence.
3. Select 9:16, 1080p and the desired 30/60 FPS; choose Hinglish narrator, voice speed, video speed, BGM and SFX.
4. Generate, then inspect the MP4, captions and SEO metadata. Illustrative outputs are labeled; the system does not execute code or verify real tests.
5. The same supplied Supabase schema migration as v2.0 is still needed if you have not applied it. No new database schema is needed beyond v2.0.

## Local showcases (no credentials)
From repository root: `python worker/sound_design.py` and `python worker/video-engine/examples/create_storyboard_showcases.py`.
From `worker/video-engine`, after `npm ci`:

```sh
npx remotion render src/index.ts ExplainerVideo out/storyboard-01-technical-hooks.mp4 --props=examples/storyboard-01-technical-hooks.json --codec=h264 --audio-codec=aac --pixel-format=yuv420p
npx remotion render src/index.ts ExplainerVideo out/storyboard-02-agentic-workflows.mp4 --props=examples/storyboard-02-agentic-workflows.json --codec=h264 --audio-codec=aac --pixel-format=yuv420p
npx remotion render src/index.ts ExplainerVideo out/storyboard-03-developer-insights.mp4 --props=examples/storyboard-03-developer-insights.json --codec=h264 --audio-codec=aac --pixel-format=yuv420p
```

The showcase files use music/SFX only; they deliberately contain no synthetic spoken narration. The live provider integration is unchanged from 2.0 and needs a valid Gemini/Edge TTS environment.
