# Phase 1 — Foundations (Complete)

| Task | Status | Notes |
|---|---|---|
| 1.1 Next.js on Vercel path | Done | App in `web/`; connect Vercel project when deploying |
| 1.2 Store choice | Done | **File store** (Phase 0 decision). `DATABASE_URL` optional later |
| 1.3 Railway | Deferred | Not required for Phase 1 |
| 1.4 Source register API/UI | Done | `GET/POST /api/sources`, `/sources` |
| 1.5 Evidence store API/UI | Done | `GET/POST /api/evidence`, `/evidence` |
| 1.6 Evidence ID generator | Done | `EV-0001`… via `lib/store/ids.ts` |
| 1.7 Manual import | Done | Form + JSON + CSV + file upload at `/evidence/import` |
| 1.8 Dedup helper | Done | Exact + near (token Dice ≥ 0.92); disposition fields |
| 1.9 PII + out-of-scope gate | Done | `pii.ts`, `gates.ts` (blocks UC login/app) |

## Exit criteria

- Seed + imports carry evidence_id, source, locator, collected_at, access_method  
- Blank segment fields → `unknown`  
- Secrets only via env (`.env.example`)  

## Run

```bash
cd web
cp .env.example .env.local
npm run dev
```

- Health: `GET /api/health`  
- Reset seed (dev): `POST /api/store/reset`  
