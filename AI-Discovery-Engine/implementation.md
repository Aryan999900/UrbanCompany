# AI Discovery Engine — Phase-Wise Implementation Plan

## Overview

Build a **testable, evidence-linked discovery web app** for Part 1 grading: source intake → AI coding → human review → opportunity comparison → AI Evidence Log.

**Deployment target**

| Surface | Host |
|---|---|
| UI + public testable link | **Vercel** |
| API / DB / batch jobs | **Railway** only if required |

Aligned with `architecture.md` and `../PRD.md`. Timeline assumes a compressed path to the **13 Dec 2026** submission; adjust day counts if starting earlier.

---

## Phase 0 — Research Setup

**Status:** ✅ Complete (artifacts under `docs/phase0/`, `data/`, `schemas/`, `web/`)

**Goal:** Decide scope so collection, coding, and hosting do not thrash later.

**Duration:** ~0.5–1 day

### Tasks

| # | Task | Done when | Artifact |
|---|---|---|---|
| 0.1 | Lock research questions (from problem statement) | Question list written and prioritized | `docs/phase0/research-questions.md` |
| 0.2 | Choose feasible source mix (3–5 source classes minimum) | Source shortlist with why each is included | `docs/phase0/source-mix.md` |
| 0.3 | Define date window and category focus | Window + categories documented | `docs/phase0/source-mix.md` |
| 0.4 | Permission / terms check per source | Pass / exclude recorded in source register template | `data/source-register.template.json` |
| 0.5 | Draft inclusion / exclusion rules | Written rules (e.g. exclude spam, ads, non-India, non-home-service) | `docs/phase0/inclusion-exclusion-rules.md` |
| 0.6 | Finalize evidence schema + v0 codebook | Fields match architecture §4.2–4.3 | `schemas/*`, `data/codebook.v0.json` |
| 0.7 | Confirm hosting: Vercel UI; decide Railway yes/no | Written decision (Vercel-only vs Vercel + Railway) | `docs/phase0/hosting-decision.md` — **Vercel-first; Railway deferred** |
| 0.8 | Create app repo + empty schema stubs | Next.js (or similar) project scaffolded; env template exists | `web/` + `web/.env.example` |

### Deliverables

- Source register template (empty rows ready) — `data/source-register.template.json`
- Codebook v0 — `data/codebook.v0.json`
- Hosting decision note (Vercel ± Railway) + `.env.example` — `docs/phase0/hosting-decision.md`, `web/.env.example`

### Exit criteria

- At least one permitted path per chosen source class ✅
- No planned collection from logged-in UC app/pages ✅
- Clear rule for when Railway is introduced ✅

---

## Phase 1 — Foundations (App + Store + Intake)

**Status:** ✅ Complete (see `docs/phase1/README.md`)

**Goal:** Deployable app shell with a reliable place to put evidence and provenance.

**Duration:** ~1–1.5 days

### Tasks

| # | Task | Done when | Artifact |
|---|---|---|---|
| 1.1 | Scaffold Next.js app and connect Vercel project | App builds; connect Vercel when deploying | `web/` (deploy step: push + Vercel project) |
| 1.2 | Choose store: Vercel Postgres **or** Railway Postgres | File store chosen per Phase 0; `DATABASE_URL` optional later | `web/src/lib/store/*`, local `web/data/store` |
| 1.3 | If store/API needs always-on service → create Railway service | **Deferred** — not required | `docs/phase0/hosting-decision.md` |
| 1.4 | Implement source register schema/API | Can log query, window, access, funnel counts | `GET/POST /api/sources`, `/sources` |
| 1.5 | Implement evidence store schema/API | All core fields + `review_status` | `GET/POST /api/evidence`, `/evidence` |
| 1.6 | Evidence ID generator (`EV-0001`…) | Stable IDs assigned on import | `web/src/lib/store/ids.ts` |
| 1.7 | Manual import path (CSV / JSON / form) in UI | Researcher can add ≥10 items end-to-end | `/evidence/import` + 12 seed fixtures |
| 1.8 | Dedup helper (exact + near-duplicate flag) | Duplicates flagged; disposition field exists | `web/src/lib/store/dedup.ts` |
| 1.9 | PII / excerpt guidelines + out-of-scope gate | Redaction + UC login/app blocked | `pii.ts`, `gates.ts` |

### Deliverables

- Working source register + evidence store with sample imports ✅
- Railway service only if required → **not required** ✅
- Vercel preview URL → connect repo to Vercel when ready to share

### Exit criteria

- 100% of sample items have source type, locator or “manual ref”, collection date, access method, evidence ID ✅
- Unknown fields stored as `unknown`, not blank-guessed ✅
- Secrets are host env vars only (not committed) ✅

---

## Phase 2 — Collection Wave 1

**Status:** ✅ Complete (see `docs/phase2/README.md`)

**Goal:** Build a usable evidence corpus across source classes.

**Duration:** ~1–1.5 days

### Tasks

| # | Task | Done when | Artifact |
|---|---|---|---|
| 2.1 | Collect App Store / Play Store reviews (permitted) | Volume + funnel logged | Play reviews in `data/wave1/evidence.wave1.json` |
| 2.2 | Collect review / complaint site items | Same | Trustpilot + MouthShut items |
| 2.3 | Collect Reddit / city-household threads | Context + reply notes preserved where needed | Bangalore / Navi Mumbai / Nagpur / India |
| 2.4 | Collect social / YouTube comments (if permitted) | Video/post context recorded | YouTube included (creator-flagged); **SRC-SOCIAL excluded** |
| 2.5 | Add company disclosures (labelled separately) | Tagged `company_disclosure` | FY23 IR + FY25 annual report |
| 2.6 | Screen against inclusion rules | Included vs excluded counts filled | `data/wave1/screening-log.json` |
| 2.7 | Refresh source coverage view | Mix by class + date range visible | `/coverage`, `GET /api/coverage` |

### Volume guidance

Prefer **quality + diversity** over raw volume. A few dozen well-documented items across classes beats hundreds from one angry forum. Report actual N transparently.

**Wave 1 result:** 30 included items across 7 sources / 5+ classes (app_review, complaint_review, reddit, youtube, company_disclosure).

### Deliverables

- Populated evidence store (Wave 1) ✅ `data/wave1/` + `web/src/data/evidence.json`
- Source coverage snapshot ✅ `/coverage`

### Exit criteria

- ≥3 source classes with included items ✅
- Customer voice and company disclosures separable ✅
- Exclusions and access limits recorded ✅

---

## Phase 3 — AI Coding Pipeline

**Status:** ✅ Complete (see `docs/phase3/README.md`)

**Goal:** Draft labels at scale without presenting them as findings.

**Duration:** ~1 day

### Tasks

| # | Task | Done when | Artifact |
|---|---|---|---|
| 3.1 | Write structured coding prompt (JSON schema) | Prompt versioned; matches codebook | `coding-prompt-v1`, `data/coding/prompt.v1.md` |
| 3.2 | Wire server-side coding endpoint (Vercel Route Handler first) | Items get `ai_draft` codes + summaries | `POST /api/coding/run`, `/coding` |
| 3.3 | If full-corpus batch exceeds serverless limits → move job to Railway | Chunked on Vercel (size 5); Railway documented | status `railway_trigger` note |
| 3.4 | Enforce evidence linking | Every AI claim references `evidence_id` | `lib/coding/guards.ts` |
| 3.5 | Separate observation vs interpretation in output | Two fields or clear markers | draft schema fields |
| 3.6 | Block inference of city / household / UC identity / repeat | Prompt + post-check for forbidden guesses | guards + prompt rules |
| 3.7 | Preserve original AI output field | Needed for correction examples later | full JSON in `ai_output` |
| 3.8 | Smoke-test on 5–10 items via deployed preview | Full Wave 1 pass (30/`ai_draft`) | `scripts/smoke-coding.ts` |

### Deliverables

- Versioned coding prompt + schema ✅
- First full AI pass on Wave 1 corpus (status = `ai_draft`) ✅ (heuristic without keys; LLM when configured)
- Documented path: Vercel-only vs Railway worker for batch ✅

### Exit criteria

- No final theme uses unreviewed AI output ✅ (themes not built yet; drafts only)
- Sentiment never stands alone as an opportunity label ✅
- LLM keys never exposed to the browser ✅

---

## Phase 4 — Human Review & Codebook Hardening

**Status:** ✅ Complete (see `docs/phase4/README.md`)

**Goal:** Make the corpus trustworthy.

**Duration:** ~1 day

### Tasks

| # | Task | Done when | Artifact |
|---|---|---|---|
| 4.1 | Review all items used for findings (or stratified sample if large) | Status → reviewed / corrected / excluded | 26 reviewed + 4 corrected |
| 4.2 | Correct weak codes; log reasons | ≥2–3 correction examples already captured | 4 corrections (`CORR-001`…`004`) |
| 4.3 | Resolve duplicate dispositions | Include / exclude / merge decided | Review UI + API field |
| 4.4 | Promote codebook v0 → v1 | Definitions updated from review learnings | `data/codebook.v1.json` |
| 4.5 | Re-run AI only where codebook changed materially | Optional; document if done | **Skipped** — clarifications applied via human corrections |
| 4.6 | Build filterable review view on Vercel UI | Filters: source, journey, code, status, unknowns | `/review` |

### Deliverables

- Reviewed evidence set ✅
- Codebook v1 ✅
- Correction trail started ✅

### Exit criteria

- Zero unreviewed AI drafts cited in synthesis draft ✅ (`ready_for_synthesis`)
- Unknown discipline audited on a spot-check sample ✅

---

## Phase 5 — Themes & Opportunity Comparison

**Status:** ✅ Complete (see `docs/phase5/README.md`)

**Goal:** Move beyond summaries to comparable opportunity candidates.

**Duration:** ~1 day

### Tasks

| # | Task | Done when | Artifact |
|---|---|---|---|
| 5.1 | Cluster reviewed codes into themes | Theme list with representative evidence IDs | `/themes`, 5 themes |
| 5.2 | Attach counterevidence per theme | At least one complicating item or “none found” note | Per-theme counter IDs/notes |
| 5.3 | Build opportunity cards (architecture comparison schema) | Need, journey, workaround, footprint, return link, bias, research implication | `/opportunities` |
| 5.4 | Source-mix and bias banners on every card | Self-selection + silent non-returner notes present | Card banners + global bias |
| 5.5 | Segment comparisons only where attributes exist | Thin cells caveated or suppressed | `segment_clues.caveat` |
| 5.6 | Prioritization rubric (explicit, provisional) | Rubric shown; volume ≠ market size | Weighted rubric on page |
| 5.7 | Draft opportunity brief + in-app opportunity pages | Editable brief / slide-ready bullets; visible on Vercel preview | `/brief`, `data/wave1/opportunity-brief.wave1.json` |

### Deliverables

- Theme board ✅
- Opportunity shortlist (typically 3–6 candidates) ✅ (5)
- Research-implication / interview question gap list ✅

### Exit criteria

- Every shortlisted opportunity has evidence IDs + limitations ✅
- Counts labeled as public items, not customers ✅
- Repeat status unknown unless stated ✅

---

## Phase 6 — Quality Validation (Golden Set)

**Status:** ✅ Complete (see `docs/phase6/README.md`)

**Goal:** Satisfy AI Evidence Log quality requirements.

**Duration:** ~0.5–1 day

### Tasks

| # | Task | Done when | Artifact |
|---|---|---|---|
| 6.1 | Select ~20 items for golden set (stratify by source/theme if possible) | List locked | `data/wave1/golden-set.json` (n=20) |
| 6.2 | Hand-label independently of (or blind to) final AI labels where practical | Human labels recorded | Per-item `human` bundles |
| 6.3 | Compare engine vs human by label dimension | Agreement table with numerators/denominators | `golden-set-agreement.json`; overall 11/20 |
| 6.4 | Document every disagreement | Root cause notes (prompt, ambiguity, missing context) | 9 disagreements on `/evidence-log` |
| 6.5 | Finalize 2–3 rejected/corrected AI examples | Original, correction, evidence, reason | EX-01…EX-03 pack |
| 6.6 | Run quality checklist | Provenance, context, codes, unsupported claims, dupes, unknowns, bias | `quality-checklist.json` all PASS |

### Deliverables

- Golden-set agreement report ✅
- Correction examples pack ✅
- Checklist sign-off ✅
- In-app Evidence Log ✅ (`/evidence-log`, `GET /api/evidence-log`)

### Exit criteria

- Evidence Log quality section complete enough to share ✅
- Unsupported claims removed from opportunity brief ✅

---

## Phase 7 — Deploy, Share & Polish

**Goal:** Mentors can open the production URL, test, and audit the workflow.

**Duration:** ~0.5–1 day

### Tasks

| # | Task | Done when | Status |
|---|---|---|---|
| 7.1 | Promote Vercel preview → production | Stable public URL (Part 1 engine link) | Done — https://web-delta-topaz-48.vercel.app |
| 7.2 | If using Railway: pin production API URL + env parity with Vercel | UI talks to prod API; health check green | N/A — Vercel-only for Part 1 |
| 7.3 | Publish AI Evidence Log (in-app page and/or Doc with view-anyone access) | Sources/volume + golden set + corrections | Done — `/evidence-log` |
| 7.4 | Write 1-slide workflow explanation content | Gather → analyze → themes → validate (+ where hosted) | Done — `/slide` |
| 7.5 | First-use path walkthrough (5 steps) on production | Matches architecture handoff | Done — `/walkthrough` |
| 7.6 | Scrub PII; lock down write/admin routes for public mentor access | Safe open view; secrets not in client | Done — PII on import + production write lock |
| 7.7 | Optional Wave 2 collection for thin themes | Only if a critical gap is blocking comparison | Skipped — Groq-1000 corpus shipped |
| 7.8 | Handoff note to Parts 2–3 | Hypotheses + what interviews must check | Done — `/brief` Parts 2–3 section |

### Deliverables (Part 1)

| Artifact | Location |
|---|---|
| Testable discovery engine | **Vercel production URL** |
| Backend (if used) | **Railway** service URL (not required as the primary mentor link) |
| AI Evidence Log | In-app export / Doc with view access |
| One-slide explanation copy | Deck-ready |
| Opportunity hypotheses | Brief for metric + interview design |

### Exit criteria

- Reviewer can open the Vercel URL, open a theme, and click through to evidence
- Evidence Log meets brief requirements
- Limitations and bias are visible without digging
- Production env vars set on Vercel (and Railway if present)

---

## Phase Summary

| Phase number | Phase name | Phase description |
|---|---|---|
| 0 | Research Setup | Lock research questions, source mix, date window, permissions, inclusion rules, evidence schema, codebook v0, and hosting (Vercel-first; Railway deferred); scaffold the Next.js app. |
| 1 | Foundations (App + Store + Intake) | Build a deployable app shell with source register, evidence store, EV-#### IDs, CSV/JSON/form import, dedup flags, and PII / out-of-scope gates. |
| 2 | Collection Wave 1 | Gather a usable multi-source public evidence corpus (app reviews, complaints, Reddit, social/YouTube, company disclosures), screen it, and log coverage. |
| 3 | AI Coding Pipeline | Draft structured labels and summaries at scale via server-side AI (Vercel first; Railway if batch needs it) without treating drafts as findings. |
| 4 | Human Review & Codebook Hardening | Review/correct AI codes, resolve duplicates, promote codebook to v1, and make the corpus trustworthy for synthesis. |
| 5 | Themes & Opportunity Comparison | Cluster reviewed evidence into themes and comparable opportunity candidates with evidence IDs, counterevidence, bias notes, and research implications. |
| 6 | Quality Validation (Golden Set) | Hand-label ~20 items, measure engine agreement, document 2–3 AI corrections, and complete Evidence Log quality checks. |
| 7 | Deploy, Share & Polish | Ship the Vercel production URL, publish the AI Evidence Log, scrub PII, and hand off hypotheses to Parts 2–3. |

---

## Parallel Tracks (optional)

If two people (or AI + you) work in parallel:

- **Track A:** Collection adapters / imports (Phases 1–2)
- **Track B:** Vercel UI + coding prompt + review UX (Phases 0, 1, 3–4)
- **Track C (only if needed):** Railway API/worker + Postgres (Phases 1, 3)
- **Merge before Phase 5** so synthesis only uses reviewed evidence

---

## Risks During Implementation

| Risk | Mitigation in plan |
|---|---|
| Source access blocked mid-project | Phase 0 permission gate; log exclusions; swap source class early |
| Time spent polishing UI over evidence | Ship a thin Vercel UI; Phase 7 polish only after Phase 6 |
| Serverless timeouts on batch AI | Start on Vercel; move batch to Railway in Phase 3 if needed |
| Vercel ↔ Railway env drift | Same `.env.example`; checklist in Phase 7 |
| AI overclaiming | Phase 3 schema + Phase 4 review + Phase 6 golden set |
| Complaint-only corpus | Phase 2 multi-class requirement; Phase 5 bias notes |
| Scope creep into MVP | Explicit boundary: stop at hypotheses; no Part 5 build here |

---

## Definition of Done (engine)

The AI Discovery Engine is done for Part 1 when:

1. A stranger can open the **Vercel production URL** and run or inspect the workflow end-to-end  
2. Themes and opportunities are evidence-linked and bias-aware  
3. The AI Evidence Log includes sources/volume, ~20-item agreement, and 2–3 corrections  
4. Railway is used only where required, and does not block mentor access to the primary UI  
5. Outputs are ready to inform metric decomposition and interview design — without claiming the final problem is proven 

---

## Related Docs

- `problemstatement.md`
- `architecture.md`
- `../PRD.md`
- `../GraduationProject3.md`
