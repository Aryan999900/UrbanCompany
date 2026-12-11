# Wave 2 — Balanced multi-source corpus

Wave 2 was rebuilt to stop Android Play dominance. Non-app sources are maximized; Android and iOS fill the remainder evenly to keep **N ≥ 1500**.

## Current mix (after balance rebuild)

| source_id | Class | Approx N |
|---|---|---:|
| SRC-APP-ANDROID | app_review | ~390 |
| SRC-APP-IOS | app_review | ~390 |
| SRC-YOUTUBE | youtube | ~320 |
| SRC-COMPLAINT | complaint_review (Mouthshut) | ~255 |
| SRC-REDDIT | reddit | ~115 |
| SRC-TRUSTPILOT | complaint_review | ~70 |
| SRC-EARNINGS | company_disclosure | 2 |

**Total:** ~1550 (includes Wave 1 curated 30).

## Collection methods (public only)

| Source | Method |
|---|---|
| Google Play | `google-play-scraper` (IN) — **capped** |
| App Store | `app-store-scraper` (IN preferred) |
| Mouthshut | Browser session fetch of public review pages |
| Trustpilot | Public page WebFetch |
| Reddit | Public thread `.json` via WebFetch |
| YouTube | Piped public comments API |

Reddit/Trustpilot remain thinner because live search APIs return 403; volume is whatever public thread/page harvest allows.

## Status

New Wave 2 items are `ai_draft` (heuristic). Themes/opportunities still use Wave 1 **reviewed/corrected** items only.

## Commands

```bash
cd web
npm run wave2:balanced   # rebuild seeds + clear local store
```

Then refresh the app (or `POST /api/store/reset`).
