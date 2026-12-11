# AI Discovery Engine — Architecture

## 1. Purpose

An analyst-facing, AI-assisted research workflow that turns **permitted public conversations** about home services into **evidence-linked themes and opportunity candidates** related to 90-day repeat booking.

Design principle: **Evidence before explanation.** Every theme and opportunity must be traceable to public excerpts, with bias and unknowns visible.

---

## 2. High-Level System View

### 2.1 Logical layers

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         RESEARCHER / MENTOR UI                           │
│  Source Register · Evidence Browser · Review · Themes · Exports          │
└────────────▲─────────────────────▲──────────────────────▲────────────────┘
             │                     │                      │
┌────────────┴────────────┐ ┌──────┴──────────┐ ┌─────────┴───────────────┐
│   Ingestion Layer       │ │  Analysis Layer │ │  Synthesis & Export     │
│  · Source planning      │ │  · Codebook     │ │  · Theme grouping       │
│  · Permitted collection │ │  · AI coding    │ │  · Opportunity compare  │
│  · Manual import        │ │  · Human review │ │  · Bias / gap notes     │
│  · Dedup / normalize    │ │  · Corrections  │ │  · Evidence log export  │
└────────────┬────────────┘ └──────┬──────────┘ └─────────┬───────────────┘
             │                     │                      │
             └─────────────────────┼──────────────────────┘
                                   ▼
                    ┌──────────────────────────────┐
                    │         Evidence Store       │
                    │  items · metadata · codes    │
                    │  review trail · golden set   │
                    └──────────────────────────────┘
```

Optional: a retrieval (RAG) step over the evidence store for theme synthesis. Not required if the store is small enough for batch coding + SQL/filter queries.

### 2.2 Deployment topology

```
                    ┌─────────────────────────────────┐
                    │   Mentors / researcher browser  │
                    └────────────────┬────────────────┘
                                     │ HTTPS
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│  VERCEL                                                                │
│  · Next.js (or similar) UI: register, browse, review, themes, export   │
│  · Public production URL = Part 1 “testable discovery engine” link     │
│  · Optional Route Handlers / serverless for light API + AI calls       │
└────────────────────────────┬───────────────────────────────────────────┘
                             │ API (only if backend needed)
                             ▼
┌────────────────────────────────────────────────────────────────────────┐
│  RAILWAY (optional)                                                    │
│  · API service (Node/Python) for batch AI coding, imports, synthesis   │
│  · Persistent DB (Postgres) for evidence store when serverless is      │
│    insufficient                                                        │
│  · Longer-running jobs beyond Vercel function time limits              │
└────────────────────────────────────────────────────────────────────────┘
```

**When Railway is required:** persistent relational store shared across sessions, long AI batch jobs, or background workers. **When Vercel alone is enough:** small corpus, serverless AI coding, and a lightweight store (e.g. Vercel Postgres / KV, or file/seeded JSON for a demo corpus).

---

## 3. Logical Pipeline

| Stage | Input | Output | Owner |
|---|---|---|---|
| **1. Source planning** | Research questions, allowed source classes | Source register rows (query, window, access method, permission status) | Researcher |
| **2. Collection / import** | Public URLs, exports, or manual paste | Raw items + provenance | Researcher (+ optional adapters) |
| **3. Preparation** | Raw items | `evidence_id`, excerpt, metadata, duplicate flags, PII minimized | System + researcher |
| **4. AI-assisted coding** | Prepared evidence + codebook | Draft labels, short summaries, linked evidence IDs | AI (unreviewed) |
| **5. Human review** | AI drafts | Approved / corrected / rejected codes + rationale | Researcher |
| **6. Theme & opportunity synthesis** | Reviewed codes | Themes, opportunity cards, counterevidence, research implications | AI draft + researcher |
| **7. Validation & export** | Golden set + corrections | Agreement report, AI Evidence Log, opportunity brief | Researcher |

---

## 4. Component Architecture

### 4.1 Source Register

Tracks what was searched and why — not just what was kept.

| Field | Role |
|---|---|
| `source_id` | Stable ID |
| `source_class` | App review, complaint site, Reddit, social, YouTube, company disclosure, other |
| `platform` | Named platform/publication |
| `query_or_selection_rule` | How material was found |
| `date_window` | Target published range |
| `access_method` | Manual / official API / permitted export |
| `permission_check` | Terms/access noted; pass / exclude |
| `found / screened / included / excluded` | Volume funnel |
| `exclusion_reasons` | Why items or the whole source were dropped |

**Hard rule:** logged-in Urban Company pages and the app are blocked / flagged as out of scope.

### 4.2 Evidence Store

Unit of analysis = one public item or a clearly defined excerpt.

**Core record**

| Field | Notes |
|---|---|
| `evidence_id` | Citation key (e.g. `EV-0042`) |
| `source_id` | FK to source register |
| `source_locator` | Public URL or permitted reference |
| `published_at` / `collected_at` | Dates; unknown if missing |
| `content_excerpt` | Verbatim; paraphrase/translation flagged separately |
| `service_category`, `city`, `household_context`, `discovery_channel` | Explicit only → else `unknown` |
| `booking_or_repeat_status` | Stated / not stated / unknown — **never inferred from sentiment** |
| `journey_moment` | Need trigger → discovery → booking → completion → follow-up → later need → repeat decision / other / unknown |
| `codes[]` | From codebook |
| `sentiment` | Optional; never a substitute for need/behavior |
| `review_status` | `ai_draft` · `reviewed` · `corrected` · `excluded` · `pending` |
| `ai_output` / `corrected_output` / `correction_reason` | For evidence log |

### 4.3 Codebook (versioned)

Editable label definitions for:

- Journey moment
- Need / expectation
- Decision trigger
- Alternative / workaround
- Stated return reason or barrier
- Outcome
- Evidence polarity / counterexample flag

Each code has: definition, positive example, negative example, “do not infer” notes. Codebook version is stamped on every coding run.

### 4.4 AI Analysis Step

Responsibilities:

1. Propose codes + 1–2 sentence evidence-grounded summary per item
2. Always return linked `evidence_id`s and excerpts
3. Separate **observed statement** vs **interpretation**
4. Leave unsupported attributes as `unknown`
5. Refuse unsupported causal claims (e. of “customers churn because…”) unless the excerpt states it

**Recommended interface:** structured JSON output matching the evidence schema + a short rationale field. Batch process items; do not rely on a free-form chat alone.

### 4.5 Review Interface

Minimum researcher actions:

- Approve / edit / reject codes
- Mark unknown vs force a label
- Merge or exclude duplicates
- Attach correction reason (feeds Evidence Log)
- Filter by source, date, category, journey moment, code, review status

UI must visually distinguish **AI draft** from **researcher-approved**.

### 4.6 Synthesis & Opportunity Layer

Groups reviewed evidence into themes, then into **opportunity candidates** with a fixed comparison schema:

| Dimension | Content |
|---|---|
| Customer need / tension | Plain language, grounded in evidence |
| Journey context | When it appears |
| Workaround | What they did instead / next |
| Evidence footprint | Item count, source mix, date range, evidence IDs |
| Segment clues | Only where stated |
| Return relationship | Stated / absent / unknown |
| Counterevidence | Contradictions |
| Bias & confidence | Limitations |
| Research implication | What to check in metric breakdown / interviews |

Counts = **analyzed public items**, never customers or prevalence.

### 4.7 Validation & Export

Produces Part 1 deliverables:

1. **Testable workflow link** — **Vercel production URL** (Railway backend URL is secondary/internal if used)
2. **AI Evidence Log** (in-app page and/or Doc with view access for anyone with the link)
   - Sources + volume
   - Golden set (~20 items): human vs engine labels, agreement by dimension
   - 2–3 rejected/corrected AI outputs with reasons
3. **Opportunity brief** for deck / handoff to Parts 2–3
4. **One-slide workflow explanation** inputs (include Vercel ± Railway hosting)

---

## 5. Deployment & Stack

### 5.1 Hosting decisions

| Concern | Choice | Notes |
|---|---|---|
| Front end / researcher UI | **Vercel** | Primary deliverable URL for mentors |
| Backend API / workers | **Railway** (if required) | Use when jobs exceed serverless limits or need a always-on API |
| Evidence store | Vercel-managed DB **or** Railway Postgres | Prefer one durable store; avoid dual-write |
| AI providers | Claude / OpenAI (server-side only) | Keys in Vercel/Railway env vars |
| Evidence Log share | In-app export page **and/or** public Doc with view link | Must be openable without special login where the brief requires it |

### 5.2 Recommended application stack

| Layer | Choice |
|---|---|
| UI | Next.js (App Router) on Vercel |
| API | Next.js Route Handlers first; promote heavy paths to Railway |
| Store | Postgres (Railway or Vercel Postgres) for sources, evidence, codes, golden set |
| AI coding | Server-side structured JSON calls (batch endpoint) |
| Collection | Manual CSV/JSON import in UI + permitted public adapters |
| Auth (optional) | Simple shared reviewer passcode or open read-only demo mode for mentors |
| Secrets | `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`, `DATABASE_URL`, `RAILWAY_*` only in host env |

### 5.3 Vercel vs Railway split

| Workload | Prefer |
|---|---|
| Pages, filters, review UI, Evidence Log views | Vercel |
| Single-item or small-batch AI coding (within serverless timeout) | Vercel Route Handlers |
| Full-corpus batch coding, long synthesis, cron-like refresh | Railway worker / API |
| Durable multi-session evidence store | Railway Postgres (or Vercel Postgres if staying single-host) |

### 5.4 Environment & security

- Never call LLM providers from the browser with a raw secret.
- CORS: Vercel origin → Railway API only.
- Public mentor mode should expose reviewed evidence and exports, not write APIs or admin keys.
- Scrub PII before anything is publicly viewable.

**Avoid for Part 1:** unauthorized scrapers, logged-in UC access, auto-messaging authors, treating chatbots as the product.

---

## 6. Data Flow (sequence)

```
Researcher defines sources
        │
        ▼
Permission gate ──fail──► log exclusion, stop
        │ pass
        ▼
Collect / import items
        │
        ▼
Normalize + evidence_id + dedup flag
        │
        ▼
AI proposes codes (status = ai_draft)
        │
        ▼
Researcher review ──correct──► store original + correction
        │ approve
        ▼
Theme clustering + opportunity cards
        │
        ▼
Golden-set eval + bias notes
        │
        ▼
Export Evidence Log + opportunity brief
```

---

## 7. Bias & Safety Controls (built into architecture)

| Risk | Architectural control |
|---|---|
| Negative-post overrepresentation | Source-mix dashboard; require multi-class sourcing notes on every synthesis |
| Silent non-returners invisible | `booking_or_repeat_status` defaults to unknown; gap list for interviews |
| AI hallucination / overclaim | Evidence ID required on claims; unreviewed drafts cannot appear in final findings |
| Inferring demographics / UC identity | Schema forbids inference; unknown is first-class |
| Duplicate inflation | Dedup flags + unique-item counts in footprints |
| Company voice ≠ customer voice | Separate `source_class = company_disclosure` channel in synthesis |
| PII leakage | Excerpt minimization; export scrub checklist |

---

## 8. Output Contract

Any pattern claim must include:

1. What was **observed** (quotes / paraphrases flagged)
2. **How many** public items, of **which source types**
3. **Evidence IDs / locators**
4. What is **unknown or contradictory**
5. A **limitation** note

The system **must not** emit customer-level 90-day repeat rates from public posts.

---

## 9. Non-Goals (architecture boundary)

- Part 5 customer-facing MVP
- Official business-metric calculation
- Causal proof that fixing a theme raises repeat booking
- Automatic final problem selection without human review
- Mandatory Railway usage when a Vercel-only deployment already meets the testable-link requirement

---

## 10. Related Docs

- `problemstatement.md` — why the engine exists
- `implementation.md` — phase-wise build plan
- `edge-case.md` — corner scenarios
- `docs/phase0/` — locked Phase 0 research setup
- `docs/phase1/` — foundations (store, APIs, import)
- `docs/phase2/` — Wave 1 collection + coverage
- `docs/phase3/` — AI coding pipeline
- `docs/phase4/` — human review + codebook v1
- `docs/phase5/` — themes + opportunity comparison
- `docs/phase6/` — golden-set validation + Evidence Log quality
- `../PRD.md` — full product requirements
- `../GraduationProject3.md` — project brief (Part 1)
