# Local setup

Setup checklist for 2026-11-11, following the source deployment in `README.md`.

- [x] Read the README, package manifests, startup configuration, and available tests.
- [x] Check prerequisites and existing changes. Node.js 24 and uv are installed;
  the inherited Python 3.13 environment belongs to another project and was not used.
- [x] Install locked root and frontend Node dependencies with `npm ci`.
- [x] Install an isolated Python 3.11 backend environment with `uv sync --locked`.
- [x] Build the frontend and run the local backend tests with synthetic credentials.
- [x] Smoke-test frontend and backend startup without provider requests.
- [x] Record verification results and the remaining manual configuration steps.

Credential files are protected in this workspace. Setup must not read or overwrite
them. Live provider validation and simulations require the user's configuration.

## Manual configuration after installation

1. Obtain an API key for an OpenAI-compatible LLM provider. Record that provider's
   API base URL and exact model identifier. The README example uses Alibaba
   DashScope with `https://dashscope.aliyuncs.com/compatible-mode/v1` and `qwen-plus`.
2. Create or select a Zep Cloud project at <https://app.getzep.com/> and obtain its
   API key. The application supports Zep Cloud; do not set `ZEP_API_URL`.
3. Using your own editor, create or update the root `.env` with these settings,
   substituting your real keys, endpoint, and model:

   ```dotenv
   LLM_API_KEY=replace_with_your_llm_key
   LLM_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
   LLM_MODEL_NAME=qwen-plus
   ZEP_API_KEY=replace_with_your_zep_cloud_key
   ```

   Keep keys private. If copying `.env.example`, remove its three `LLM_BOOST_*`
   placeholder settings unless configuring a working optional second model.
4. From `/home/matth/MiroFish`, run `npm run dev`. Open
   <http://localhost:3000>. The backend health endpoint is
   <http://localhost:5001/health>. Stop both services with Ctrl+C.
5. Upload a PDF, Markdown, or text source and enter your prediction requirements.
   Start with fewer than 40 simulation rounds, as suggested in the README.

## Verification

- Python 3.11.16 is installed in `backend/.venv`. Although the README allows
  Python 3.12, the locked `camel-oasis==0.2.5` and `unstructured==0.13.7` require
  Python below 3.12. `backend/.python-version` selects Python 3.11 for compatibility
  without changing dependency versions, matching the Dockerfile's Python choice.
- Root and frontend dependency installs passed without changing lockfiles.
- `npm run build` passed. Vite reported existing mixed-import and bundle-size
  warnings. npm reported a blocked esbuild postinstall; the build still passed.
- `npm run frontend` served the Vue entrypoint with HTTP 200 on port 3000.
  The temporary frontend process was stopped after verification.
- Backend installation passed using
  `env -u VIRTUAL_ENV uv sync --locked --python 3.11 --managed-python --link-mode=copy`
  from `backend`. No sibling project's environment was used.
- `uv pip check --python backend/.venv/bin/python` passed: all 148 installed
  packages are compatible. `uv run` from `backend` selects Python 3.11.16.
- Backend tests passed: 129 tests, with six upstream Zep SDK deprecation warnings.
  From `backend`, the command was:

  ```bash
  env -u ZEP_API_URL PYTHON_DOTENV_DISABLED=1 \
    LLM_API_KEY=setup-test-key ZEP_API_KEY=setup-test-key \
    LLM_BASE_URL=http://127.0.0.1:9/v1 LLM_MODEL_NAME=setup-test-model \
    .venv/bin/python -m pytest -q tests
  ```

- Simulation engine (`oasis`), PDF parser (`fitz`), Zep SDK, and OpenAI SDK imports
  passed, with model downloads disabled.
- Combined `npm run dev` startup passed: HTTP 200 from both port 3000 and
  `/health` on port 5001. The check used synthetic credentials and disabled both
  dotenv loaders with `PYTHON_DOTENV_DISABLED=1` and `FLASK_SKIP_DOTENV=1` because
  the workspace blocks credential-file access. Both temporary services were stopped.
- Real credential-file loading, provider authentication, and live simulations
  remain unverified. The next step is the manual configuration above, followed by
  normal startup from the user's terminal.

## Preserve and finalize an idle simulation

Recovery checklist for 2026-11-11:

- [x] Snapshot the completed round logs, configuration, project files, and SQLite
  databases under ignored `backend/uploads/backups/`; verify hashes and databases.
- [x] Request graceful shutdown through `/api/simulation/close-env` without
  restarting the run or deleting its data.
- [x] Poll the authoritative run status until graph-memory finalization succeeds.
- [x] Record the result and explain the context-limit errors and report next step.

The installed CAMEL library treats unrecognized model names as `UnifiedModelType`
and defaults their context budget to 999,999,999 tokens. OASIS agents do not set a
history window or an explicit context budget here. Long runs can therefore exceed
the provider's actual input limit. OASIS catches action errors and continues the
round loop, so 100% rounds alone does not establish successful agent interactions.
The fix for future runs needs an explicit context budget and bounded agent memory;
changing the model name alone does not address this fallback.

The local recovery snapshot is
`backend/uploads/backups/sim_e3595d0918dd_20261111T194050Z/`. Its manifest records
14 files; both SQLite snapshots passed `PRAGMA integrity_check`, and ordinary
files matched source SHA-256 hashes. This directory is ignored by Git.
The graceful close request succeeded. Graph-memory finalization completed at
2026-11-11T19:45:29 UTC. The authoritative run status is `completed`, with no
finalization error and all 854 recorded actions retained. The snapshot includes a
separate `finalization.json` record; both action-log hashes still match the
pre-close snapshot. Zep's final statistics recorded 364 non-idle activities in
73 batches, with zero failed batches; the other 490 action records were skipped
idle actions.

Next, keep the application running and keep the current Step 3 tab open. Click
**Generate Report** when enabled. This starts new model requests for the report
and uses the existing results. Treat the resulting report as partial because
context-limit errors prevented some agent interactions. Do not reload or reopen
Step 3: its `onMounted` hook starts a forced new simulation and the startup path
recreates its databases. Generating a report directly avoids that page-load path.
Closing the environment preserves stored results but ends live agent interviews
for this process; the snapshot is a data backup, not a resumable memory checkpoint.

If the current Step 3 tab has been closed, explicitly start report generation
from the existing results through the API, without opening Step 3 again:

```bash
curl --fail-with-body -sS http://localhost:5001/api/report/generate \
  -H 'Content-Type: application/json' \
  -H 'Accept-Language: en' \
  --data '{"simulation_id":"sim_e3595d0918dd"}'
```

This command starts new model requests; it was documented but not executed during
recovery. Use the returned `report_id` to open
`http://localhost:3000/report/<report_id>`.

### Installed OpenAI model registry

The installed versions are `camel-oasis==0.2.5` and `camel-ai==0.2.78`.
Enumerating `camel.types.ModelType` entries whose `is_openai` property is true
returns these 19 exact IDs:

| Group | Registered model IDs |
| --- | --- |
| GPT-4.1 | `gpt-4.1-2025-04-14`, `gpt-4.1-mini-2025-04-14`, `gpt-4.1-nano-2025-04-14` |
| GPT-4o | `gpt-4o`, `gpt-4o-mini` |
| GPT-5 | `gpt-5`, `gpt-5-mini`, `gpt-5-nano` |
| Reasoning models | `o1`, `o1-preview`, `o1-mini`, `o3`, `o3-mini`, `o3-pro`, `o4-mini` |
| Other older models | `gpt-3.5-turbo`, `gpt-4`, `gpt-4-turbo`, `gpt-4.5-preview` |

An offline probe of the actual model factory confirmed:

| Exact model ID | Recognized wrapper | Effective default context budget |
| --- | --- | --- |
| `gpt-4.1-mini-2025-04-14` | `ModelType` | 1,048,576 |
| `gpt-4o-mini` | `ModelType` | 128,000 |
| `gpt-5-mini` | `ModelType` | 128,000 |
| `gpt-5.4-mini` | `UnifiedModelType` fallback | 999,999,999 |

Registry recognition does not establish live availability or full endpoint
compatibility. Several registered models have already been retired, and others
have announced shutdown dates. Check the
[official OpenAI model catalog](https://developers.openai.com/api/docs/models/all)
and [deprecations](https://developers.openai.com/api/docs/deprecations) before
selecting a model. The earlier GPT-5.4 Mini recommendation missed this installed
library's context-budget fallback. Keeping a current model requires correcting
the context budget and bounding history rather than relying on this old registry.
