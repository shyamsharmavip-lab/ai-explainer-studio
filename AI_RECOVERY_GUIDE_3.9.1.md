# AI Explainer Studio 3.9.1 — installation and recovery

## Upgrade safely

1. Back up your existing repository. Extract this ZIP into a separate directory and copy its application source into the existing repository (keep its hidden .git folder, deployment settings and local .env files). The ZIP has no node_modules, build caches, Git history or API keys. The unchanged 3.9 preview video is included under samples as reference; samples and ZIP archives are ignored by Git.
2. Verify changed source with `git status --short`. Do not commit node_modules, .next, local cache or .env. Commit and push the source to your normal deployment branch, including the hidden .github/workflows/cloud-render.yml. The existing private video-metadata bucket and video-prompts bucket migration are reused; if missing, run supabase/migrations/20261220_private_video_prompts.sql. No new database schema is required.
3. Redeploy the Next.js portal so the new Manual script selector appears. Check the GitHub Actions workflow on the updated commit. A re-run of the old 3.9 job still uses its old commit, so launch a **new video** from the updated portal first.
4. Existing secrets GEMINI_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, WEBHOOK_URL and WEBHOOK_SECRET remain as configured. Keep them as GitHub Actions secrets, not variables, .env files committed to Git, or browser fields.

## Default: no new paid API key needed

In GitHub repository Settings → Secrets and variables → Actions → Variables, optional repository settings:

| Variable | Default when unset | Purpose |
|---|---|---|
| GEMINI_MODELS | gemini-3.5-flash-lite,gemini-3.8-flash | Ordered comma-separated text model IDs; up to four unique IDs |
| AI_REQUEST_TIMEOUT_SECONDS | 40 | Each attempt bounded, configurable 5–120 sec |
| AI_GENERATION_BUDGET_SECONDS | 180 | Initial script/long-prompt preparation budget, 30–900 sec; optional duration revision gets a separate budget |
| AI_FALLBACK_PROVIDERS | empty | No third-party transfer unless explicitly enabled |
| RESEARCH_ENABLED | true | Optional Gemini grounded research; skipped on timeout or failure |
| RESEARCH_MODEL | gemini-3.5-flash-lite | Override grounding model if your project requires another compatible model |
| SCRIPT_CACHE_ENABLED | true | Validated job-scoped checkpointing |
| SCRIPT_REMOTE_CACHE | true | Persist checkpoints in existing private video-metadata storage when credentials exist |

The router switches immediately to the next model after failures, skips a model on 404 or incompatible requests, skips the provider on authentication/permission errors, and makes at most two passes per operation. Transient failures get a single short, jittered retry if time remains. Long Retry-After delays are not slept through. SDK retry attempts are set to one; the Linux worker enforces hard per-request wall-clock limits. Optional research gets its own 12-second cap. A successful model is reused within the same job to avoid repeating a failing provider on every long-prompt segment.

The generation deadline is not a total video render deadline. Checkpoint I/O, optional research for short prompts, duration correction and narration/rendering run separately; user script length and network availability still matter. Very long prompts (up to the existing 100,000-word / 4MB limit) may need a larger configurable budget; successful chunk summaries are checkpointed, and the worker refuses to silently truncate unsuccessful segments.

## Optional OpenAI and Claude fallback

This is **opt-in**, not enabled by default. Using commercial API accounts can incur charges and transfers the prompt to the selected provider. Choose models your API project can access and that support the output formats. The tool does not guess third-party model IDs.

1. Add OPENAI_API_KEY (optional) and/or ANTHROPIC_API_KEY (optional) under GitHub Actions repository **Secrets**.
2. Add OPENAI_MODEL and/or ANTHROPIC_MODEL under **Variables**, using exact model IDs from the respective API consoles. OpenAI must support Chat Completions JSON mode; Claude must support Messages tool use. Both must support the requested output-token limit (32,768).
3. Add variable AI_FALLBACK_PROVIDERS = openai,anthropic (or just openai or anthropic). Gemini is initially preferred; only configured providers are contacted after Gemini fails.
4. Generate a small test video. The Actions log shows provider, model, attempt and safe error classification; the private storyboard includes script_generation metadata. No prompt text or keys are included in router diagnostics. An explicit provider content refusal is not sent to other providers to bypass the refusal.

Provider interface references:
- Google GenAI Python SDK: https://googleapis.github.io/python-genai/
- OpenAI Chat Completions: https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create
- Anthropic Messages: https://platform.claude.com/docs/en/api/http/messages/create

## Manual script mode (Gemini, OpenAI and Claude not needed)

Select **Manual script — bypass all text AI** above the prompt box. Paste spoken narration, separating scenes with blank lines or a line containing `---`. Keep stage directions out of the narration. The same technical visuals, universe controls, avatar and speech timing system are used; text mode uses the existing Macro Discovery visual family unless the selected compatible storyboard changes it.

For explicit technical diagrams/code, paste/import the sample JSON at examples/manual-salesforce-script.json or use its `scenes` format. Narration is required for each scene. Optional fields such as headline_top, scene_template, nodes, edges, code_lines and chart_bars use the existing schema. No user-supplied audio file paths or frame timings are accepted. Audio still needs the existing Edge TTS service for Indian male narration and word timing. Your narration will not be rewritten to fit a timer; actual measured audio governs duration. Manual mode accepts up to 300 scenes, each at most 5,000 characters; split long paragraphs instead of silently truncating. Very long scripts can exceed render workflow limits.

## Recovery after a failed job

- On a **3.9.1** workflow run, wait for the provider to recover, then choose Re-run jobs → Re-run failed jobs in GitHub Actions. The same project ID and input allow the worker to load a validated script from `video-metadata/<project-id>/checkpoints/<hash>.json`. The bucket is private and service-role only. Local recovery also works under worker/.cache/scripts.
- A script checkpoint is saved before any TTS call. If the runner changes, successful **script** generation and long-prompt summaries can be reused. Audio/render output may still need to be regenerated; no claim of full MP4 resume.
- Fingerprints include the prompt and relevant settings; different projects and changed input cannot use the wrong cached plan. Invalid/corrupt records are treated as cache misses. Storage failure is not a fatal script error.
- If a duration-adjustment AI request fails after the first synchronized narration, keep the earlier working plan and show a duration warning instead of failing.
- If no AI model can serve a request and no valid checkpoint exists, a clear error is stored and shown in the portal. Manual script mode remains available during text-AI outages.
- For a fresh script, start a new video project (or disable checkpoints through the optional variable). Private storage can be cleaned up using the Supabase dashboard if needed.
- This package is source code, not a live deployment. Live keys, balances, model availability, provider network access and actual hosted rendering still need to be verified in your own environment.
