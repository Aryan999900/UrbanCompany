# Phase 2 — Collection Wave 1 (Complete)

| Task | Status | Notes |
|---|---|---|
| 2.1 App Store / Play Store | Done | Public Play reviews + aggregate bias note |
| 2.2 Trustpilot / complaint forums | Done | Trustpilot + MouthShut public reviews |
| 2.3 Reddit city/household | Done | Bangalore, Navi Mumbai, Nagpur, India threads via public pages/JSON |
| 2.4 Social / YouTube | Done | YouTube creator reviews included (flagged); **SRC-SOCIAL excluded** (login wall) |
| 2.5 Company disclosures | Done | FY23 IR summary + FY25 annual report excerpts |
| 2.6 Screening | Done | `data/wave1/screening-log.json` |
| 2.7 Coverage view | Done | `/coverage` + `GET /api/coverage` |

## Corpus location

| File | Role |
|---|---|
| `data/wave1/evidence.wave1.json` | Included Wave 1 evidence (30 items) |
| `data/wave1/source-register.wave1.json` | Funnel counts after screening |
| `data/wave1/screening-log.json` | Exclusions + reasons |
| `web/src/data/evidence.json` | App seed (same corpus) |

## Access method

Manual collection from **public** pages and public Reddit JSON. No logged-in Urban Company app/pages. No unauthorized scrapers.

## Exit criteria

- ≥3 customer-voice source classes with included items ✅ (`app_review`, `complaint_review`, `reddit`, `youtube`)
- Company disclosures separable ✅ (`company_disclosure`)
- Exclusions and access limits recorded ✅

## Refresh local store

If an older Phase 1 fixture store is still on disk:

```bash
cd web
# PowerShell
Remove-Item -Recurse -Force data/store -ErrorAction SilentlyContinue
npm run dev
```

Or `POST /api/store/reset` in development.
