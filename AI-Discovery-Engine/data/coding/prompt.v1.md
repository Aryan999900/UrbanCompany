# Coding prompt v1

Canonical runtime prompt is built in `web/src/lib/coding/prompt.ts` (`CODING_PROMPT_VERSION = coding-prompt-v1`).

## Contract

- Output: JSON only (`coding-output-v1`)
- Fields: `observed_statement` vs `interpretation` (required separation)
- `evidence_id` must match the coded item
- Unknown discipline for city / household / discovery / repeat
- Sentiment never stands alone as an opportunity
- Draft status only (`ai_draft`) until Phase 4 human review

## Providers

1. Anthropic if `ANTHROPIC_API_KEY`
2. Else OpenAI if `OPENAI_API_KEY`
3. Else `heuristic_v1` (offline smoke tests)

## Batching

- Vercel Route Handler: `POST /api/coding/run` with `limit` (default chunk 5 via `CODING_CHUNK_SIZE`)
- If timeouts persist → Railway worker (documented; not required yet)
