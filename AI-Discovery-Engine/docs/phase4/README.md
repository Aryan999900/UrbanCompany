# Phase 4 — Human Review & Codebook Hardening (Complete)

| Task | Status | Notes |
|---|---|---|
| 4.1 Review items → reviewed/corrected/excluded | Done | 26 reviewed + 4 corrected; 0 ai_draft left |
| 4.2 Correction trail (≥2–3 examples) | Done | 4 corrections in `data/wave1/corrections.json` |
| 4.3 Duplicate dispositions | Done | Disposition field supported in review UI/API; none pending in Wave 1 |
| 4.4 Codebook v0 → v1 | Done | `data/codebook.v1.json` + `web/src/data/codebook.v1.json` |
| 4.5 Re-run AI after codebook change | Skipped (documented) | Clarifications applied via human corrections; full re-code not required |
| 4.6 Filterable review UI | Done | `/review` filters: source, journey, code, status, unknowns |

## Correction examples (Evidence Log)

| ID | Evidence | Why corrected |
|---|---|---|
| CORR-001 | EV-0014 | Removed false `barrier_trust_broken` on a positive multi-year returner |
| CORR-002 | EV-0027 | Removed customer habit code from company disclosure KPI text |
| CORR-003 | EV-0001 | Added price-transparency / friction codes the heuristic missed |
| CORR-004 | EV-0029 | Cleared journey coding on a bias/coverage note (not testimony) |

## Unknown discipline audit (Wave 1, n=30)

- City unknown: 18  
- Household unknown: 29  
- Discovery unknown: 30  
- Repeat unknown/not_stated: 13  

Unknowns remain unknown — not inferred during review.

## APIs / UI

| Path | Purpose |
|---|---|
| `/review` | Human review workspace |
| `GET/POST /api/review` | Summary / apply approve·correct·exclude |
| `GET /api/review/corrections` | Correction trail |

## Exit criteria

- Zero unreviewed AI drafts for synthesis ✅ (`ready_for_synthesis: true`)  
- Unknown discipline audited ✅  
- Codebook v1 + correction trail ✅  
