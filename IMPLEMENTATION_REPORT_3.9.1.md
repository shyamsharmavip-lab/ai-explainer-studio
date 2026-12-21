# AI Explainer Studio 3.9.1 — implementation report

## Root cause from incident
GitHub Actions failed during Generate AI Script & Hinglish Word-Synced Audio with a Gemini 503 UNAVAILABLE overload. The prior router tried three attempts for every preferred/discovered Flash model and let the SDK retry independently, without a total script-generation deadline. The renderer never started. This release cannot prevent an upstream service outage; it limits time wasted and provides recovery options.

## Implemented changes
- worker/ai_providers.py: bounded ordered model queue, no unbounded discovery, 40-second configurable per-attempt timeout, 180-second configurable initial planning budget, two passes maximum per operation, one jittered retry for transient failures, explicit alternate providers, sticky successful model, structured validation, safe classification, no bypass of explicit refusals. Google GenAI SDK internal retry attempts set to one.
- worker/script_checkpoint.py: local atomic and optional private remote project-scoped script checkpoints; schema and prompt/settings fingerprints, corruption detection, cache hit before research/TTS; successful long-prompt summaries also saved. The earlier original script is preserved if a duration revision fails.
- worker/manual_script.py, pipeline.py, dispatch.py and portal: exact narration or structured scene JSON, no text-AI calls in Manual mode, existing TTS pipeline retained. Add script generation metadata and studio_version 3.9.1 to the plan. Renderer/storyboard schema remains 3.9.
- Existing workflow: API secrets/variables wired, project concurrency guard, private Supabase cache credentials, specific worker error propagation instead of generic overwriting. Portal displays failed-job reason and clears stale errors during recovery.

## Verification
- 55 Python tests pass (34 original plus 21 new tests), including simulated 503, real SDK with mock HTTP transport, 429, invalid schema, 404/401, timeout, explicit refusal, fallback request formats, private remote cache recovery across runners and project isolation, manual pipeline and duration failure.
- 50 existing JavaScript renderer tests pass.
- Engine and web TypeScript checks pass. Python compilation and YAML parse pass.
- Original archive integrity: 112 files SHA-256 identical across complete video-engine, universe UI, universe planner, avatar audio envelope, visemes, voice profile and production normalization. All 30 worlds, adaptive wardrobe, 2.5D full-body animation, retained speech-mouth logic and coordinated camera unchanged.
- Existing 3.9 rendered sample and wardrobe preview included as reference. No claim of a new live render for 3.9.1.
- Tests mocked all external network requests, TTS and database when exercising the new failure/recovery paths. There were no live calls with user API credentials, no live GitHub deployment and no live Supabase writes. Real provider availability, model authorization, current account limits and hosting settings must be checked in a small deployed job.

See AI_RECOVERY_GUIDE_3.9.1.md for setup, opt-in fallback keys/variables, manual input and rerun instructions.
