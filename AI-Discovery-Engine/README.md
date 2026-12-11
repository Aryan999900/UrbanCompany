# AI Discovery Engine

Analyst-facing AI workflow for Urban Company Part 1: gather permitted public evidence, code themes, compare opportunities tied to **90-day repeat booking**, and produce an AI Evidence Log.

## Docs

| Doc | Purpose |
|---|---|
| `problemstatement.md` | Why this engine exists |
| `architecture.md` | System + Vercel/Railway topology |
| `implementation.md` | Phase-wise plan |
| `edge-case.md` | Corner scenarios |
| `docs/phase0/` | Locked Phase 0 research setup |

## Phase status

| Phase | Status | Docs |
|---|---|---|
| 0 Research setup | ✅ Complete | `docs/phase0/` |
| 1 Foundations (store + intake) | ✅ Complete | `docs/phase1/` |
| 2 Collection Wave 1 | ✅ Complete | `docs/phase2/` |
| 3 AI coding pipeline | ✅ Complete | `docs/phase3/` |
| 4 Human review | ✅ Complete | `docs/phase4/` |
| 5 Themes & opportunities | ✅ Complete | `docs/phase5/` |
| 6 Golden-set validation | ✅ Complete | `docs/phase6/` |
| 7 Deploy, share & polish | Next | `implementation.md` |

Hosting: **Vercel-first; Railway deferred.** Phase 1 uses a **file store** (`web/data/store` locally; `/tmp` on Vercel).

**Corpus volume:** ~1550 items, **source-balanced** Wave 2 (Android capped; iOS / Mouthshut / Trustpilot / Reddit / YouTube maximized). See `docs/wave2/`.

## App

```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Route | Purpose |
|---|---|
| `/` | Overview + Wave 1 stats |
| `/sources` | Source register |
| `/coverage` | Source mix + funnels + bias notes |
| `/evidence` | Evidence browser (+ AI draft preview) |
| `/coding` | Run / monitor AI coding |
| `/review` | Human review + corrections |
| `/themes` | Theme board |
| `/opportunities` | Opportunity shortlist |
| `/brief` | Slide-ready opportunity brief |
| `/evidence-log` | AI Evidence Log (golden set + agreement) |
| `/evidence/import` | Form / JSON / CSV import |
| `/api/health` | Store health |
| `/api/coverage` | Coverage snapshot JSON |
| `/api/coding/run` | Batch code evidence (server-side) |
| `/api/coding/status` | Coding provider + status counts |
| `/api/review` | Review summary + apply decisions |
| `/api/review/corrections` | Correction trail |
| `/api/synthesis` | Themes + opportunities snapshot |
| `/api/evidence-log` | Golden set, agreement, corrections, checklist |

## Data & schemas

- `data/` — source register template, evidence template, codebook v0  
- `schemas/` — JSON Schema for source + evidence  
- `web/src/data/` — seeded copies loaded by the app  
- `web/src/lib/types.ts` — TypeScript stubs  

## Deployment

- **UI:** Vercel (`web/`)  
- **Backend:** Railway only if required (see `docs/phase0/hosting-decision.md`)  
