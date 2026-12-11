# Phase 3 — AI Coding Pipeline (Complete)

| Task | Status | Notes |
|---|---|---|
| 3.1 Structured prompt + schema | Done | `coding-prompt-v1` / `coding-output-v1` |
| 3.2 Server-side coding endpoint | Done | `POST /api/coding/run`, UI `/coding` |
| 3.3 Railway if timeouts | Documented | Chunk size 5 on Vercel; Railway trigger note in status |
| 3.4 Evidence linking | Done | Guards correct mismatched `evidence_id` |
| 3.5 Observation vs interpretation | Done | Required draft fields |
| 3.6 Inference blocks | Done | city/household/discovery/repeat guards |
| 3.7 Preserve original AI output | Done | Full JSON in `ai_output` |
| 3.8 Smoke-test 5–10+ items | Done | Heuristic or LLM over Wave 1 corpus |

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/coding/status` | Provider + review_status counts |
| POST | `/api/coding/run` | Body: `{ limit?, evidence_ids?, force? }` |

## Env

```bash
# web/.env.local
ANTHROPIC_API_KEY=   # preferred
OPENAI_API_KEY=      # fallback
# CODING_CHUNK_SIZE=5
```

Without keys, `heuristic_v1` codes lexically for local/demo runs. Keys stay server-side only.

## Exit criteria

- Drafts marked `ai_draft` (not findings) ✅  
- Sentiment not treated as opportunity ✅  
- LLM keys never in client bundle ✅  
