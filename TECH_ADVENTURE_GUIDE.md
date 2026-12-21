# AI Explainer Studio 3.10.0 — Interactive Tech Adventure

## Select the combined universe

1. Install or update the project with your existing instructions and environment variables. This release does not change the Supabase database schema, GitHub workflow inputs, API keys or provider fallback setup.
2. Open the video configuration. Choose any cinematic storyboard, not **Legacy 2D**.
3. Under **Universe Style Engine → Interactive Tech Adventure**, choose **Tech Detective × Bug Hunter**.
4. Preview the five phases with the phase buttons. They are a preview only: the exported video phase is determined by the script and scene order.
5. Recommended settings: motion **Immersive**, effects intensity **70–80%**, transitions **Digital dissolve** or **Seamless portal**, dynamic camera and scene-based switching on.
6. Choose **Immersive** presenter, **Adaptive** outfit, walking and gestures on, and 60–100% presence depending on how much screen space the code needs.
7. Select 9:16 for Shorts or 16:9 for long videos. The 1:1 and 4:5 formats also remain supported.

## What changes on the timeline

| Phase | New original animation | Teaching layer |
| --- | --- | --- |
| Hook | Digital bugs move through the set; red warning rings and trails | The actual error or problem |
| Investigate | Holographic evidence, magnifier and scanning beam | Logs, code, relationships or cause |
| Hunt | Articulated bugs travel along a data path | Repeated operations, execution flow |
| Fix | A containment field closes around the digital bug | Corrected code, pattern or configuration |
| Resolve | Green verification motifs and calmer light | Takeaway and caveats |

Scene switching off keeps a stable investigation set (or hunt set for standalone Bug Hunting). Static background motion freezes animated props within each phase; transition settings still control scene cuts. Other options behave as before.

The universe is a **visual metaphor**, not an actual debugger, code executor or test runner. The existing technical storyboard remains the teaching stage. The original full-body presenter rig is retained; phase-specific gestures direct attention to the technical stage without modifying lip-sync. Adaptive outfits change jacket colors and use the existing trousers assets. It is a procedural 2.5D world, not a new photorealistic 3D avatar or physics simulation.

## Example prompt

Create a 30-second native 9:16 Salesforce Apex bulkification explainer. Open with a failed synchronous transaction caused by repeated SOQL in a loop. Investigate the loop and show an abbreviated code example. Follow the transaction as each iteration consumes one query. Demonstrate replacing the loop query with a single query using a Set of Account IDs and an IN filter. Explain that a synchronous transaction normally has a 100 SOQL-query limit; other code in the transaction also consumes that budget. Explicitly label the example as simulated, not a real execution. End with the instruction to bulkify and test. Use accurate code, short readable scenes and the selected Tech Detective × Bug Hunter universe.

The AI director adds adventure guidance when one of the three adventure presets is explicitly selected. In manual script mode narration remains exactly as supplied; the universe planner annotates the visual phases without changing narration. For short plans the planner compresses the arc; full five-phase demonstration plans show the complete progression.

## Local sample render

From the project root:

```bash
cd worker/video-engine
npm ci
npx remotion render src/index.ts ExplainerVideo out/adventure-demo.mp4 \
  --props=examples/detective-bug-hunter-demo.json \
  --codec=h264 --pixel-format=yuv420p --gl=angle
```

The demo uses five short visual-only scenes to illustrate the actual animations without requiring external AI/TTS credentials. Real generated jobs retain the existing audio and video pipeline.

## Regression checks

See `test-evidence/3.10.0/` for test logs. Run the existing `.github/workflows/regression.yml` checks after replacing source in your repository. Never commit locally installed dependency directories, API keys, private prompts, or generated caches.
