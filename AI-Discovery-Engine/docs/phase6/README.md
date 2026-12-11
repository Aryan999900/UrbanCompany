# Phase 6 — Quality Validation / Golden Set (Complete)

| Task | Status | Notes |
|---|---|---|
| 6.1 Select ~20 golden-set items | Done | Stratified n=20 locked in `golden-set.json` |
| 6.2 Independent human labels | Done | Blind to rubber-stamp approvals; codebook v1 |
| 6.3 Engine vs human agreement | Done | Numerators/denominators by dimension |
| 6.4 Document disagreements | Done | 9 items with root-cause notes |
| 6.5 Finalize 2–3 AI correction examples | Done | EX-01…EX-03 in correction-examples pack |
| 6.6 Quality checklist | Done | All PASS; open risks listed |

## Agreement snapshot (engine = heuristic_v1 draft)

| Dimension | Agree | Total | Rate |
|---|---:|---:|---:|
| codes | 12 | 20 | 60% |
| journey_moment | 20 | 20 | 100% |
| booking_or_repeat_status | 19 | 20 | 95% |
| sentiment | 20 | 20 | 100% |
| service_category | 19 | 20 | 95% |
| **overall exact** | **11** | **20** | **55%** |

n=20 is an audit sample — not a reliability guarantee.

## Stratification

| Source class | Count |
|---|---:|
| app_review | 4 |
| complaint_review | 6 |
| reddit | 7 |
| youtube | 2 |
| company_disclosure | 1 |

## Correction examples (Evidence Log)

| ID | Evidence | Why |
|---|---|---|
| EX-01 | EV-0014 | False `barrier_trust_broken` on positive returner |
| EX-02 | EV-0008 | Polarity inversion → `outcome_satisfied` on “disappointing” |
| EX-03 | EV-0027 | Company KPI coded as customer habit |

## Artifacts

| File | Role |
|---|---|
| `data/wave1/golden-set.json` | Locked roster + human/engine labels |
| `data/wave1/golden-set-agreement.json` | Agreement tables + disagreements |
| `data/wave1/correction-examples-pack.json` | 3 finalized examples |
| `data/wave1/quality-checklist.json` | Sign-off |
| `data/wave1/evidence-log.wave1.json` | Full Evidence Log snapshot |
| `/evidence-log` | In-app Evidence Log |
| `GET /api/evidence-log` | JSON export |

## Quality pass side-effects

Golden-set disagreements that polluted synthesis were applied as CORR-005…CORR-010; brief limitations reaffirm public-item counts only (no prevalence / 90-day rates).

## Exit criteria

- Evidence Log quality section shareable ✅  
- Unsupported claims scrubbed from opportunity brief ✅  
