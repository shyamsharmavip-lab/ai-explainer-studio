# AI Explainer Studio 2.1 — implementation and verification

## Scope
Built from the delivered AI Explainer Studio 2.0 source ZIP. Original Next.js application, API dispatch, Supabase migrations, GitHub Actions, voice selection, Edge TTS, Gemini planner, word timing, music/SFX, SEO/metadata and legacy renderer remain in place. No remote repository or cloud configuration was changed.

## Changes
- Twelve original procedural Three.js storyboards; one shared catalog for planner, rendering and selection tests.
- Twelve new style options in web UI and validated API allowlist; AI Automatic selects suitable styles by shot. A selected preference is used at least once when compatible and a warning is recorded otherwise.
- Renderer builds actual geometries, perspective camera, lights, object motion, projected labels and graph edges. CPU render backend projects the geometry into SVG per frame; optional GPU backend uses ThreeCanvas. Scene entrances, word-highlight glow, typed code overlay, safe-area caption placement, distinct accents and background lighting.
- Compatibility mapping to original scene IDs; no fake chart values or placeholder graph nodes when supplied source nodes are available.
- Illustrative terminal output and sample benchmark values are labeled; no generated code is executed or verified. Output labels and data edges reflect the storyboard plan, not live service activity.

## Verification
- Python: 17 unit/integration tests passed, including six new storyboard compatibility and catalog tests.
- JavaScript: 15 tests passed, including geometry animation for all 12 and uniqueness of their mesh signatures.
- Python source compilation; video engine and web TypeScript type checks passed.
- Three 10-second native 1080 × 1920, 30fps showcases cover all 12 templates (four per clip). Actual H.264/AAC output reviewed and export reports included in test-evidence/2.1.
- The supplied 2.0 materials and original fixtures remain historically separate from these new exports.

## Important limitations
- New samples contain original generated BGM/SFX and on-screen English demo text, not spoken narration. Existing Indian male Hinglish TTS/word-boundary pipeline was retained; a credentialed live generation, natural pronunciation and audio-visual sync test remain for deployment.
- All new exports use the CPU backend; GPU/WebGL and new templates at 60fps, landscape and square were not export-tested in this run. These settings remain available.
- These are stylized procedural 3D technical graphics, not photorealistic footage. CPU SVG painter ordering can produce small triangular occlusion artifacts on layered terminal surfaces; visible in the demos. A verified GPU render is a recommended next visual-quality check. No guarantee of virality or watch time.
- Actual hardware, software architecture, benchmark and test-result claims must be reviewed before publishing. The illustrative fixtures are demonstrations, not factual performance measurements.
- The deployment still needs the v2.0 private Supabase migration if not already applied. See README.md and STORYBOARD_GUIDE.md.
