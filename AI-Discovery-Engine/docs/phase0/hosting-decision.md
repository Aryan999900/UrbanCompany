# Phase 0.7 — Hosting Decision

**Date:** 10 Dec 2026  
**Decision:** **Vercel-first; Railway deferred until required**

---

## Choice

| Surface | Host | Phase 0 decision |
|---|---|---|
| Researcher / mentor UI | **Vercel** (Next.js) | **Yes — required** |
| API / batch workers | **Railway** | **Not in Phase 0–1 unless triggered** |
| Evidence store (Phase 1) | Start with **file/JSON seed + local/Vercel-friendly store**; promote to **Postgres** when persistence needed | Prefer single store; add Railway Postgres if Vercel-only persistence is insufficient |

## Why Vercel-first

- Part 1 success criterion is a **public testable URL** — Vercel production URL is the mentor link  
- Wave 1 corpus is expected to be dozens–low hundreds of items → serverless AI coding can be chunked  
- Faster path to a reviewable UI without operating two hosts on day one  

## When to introduce Railway (hard triggers)

Introduce Railway if **any** of the following becomes true:

1. Full-corpus AI batch jobs **exceed Vercel serverless timeouts** even when chunked  
2. Need an **always-on worker** or cron-like refresh  
3. Need a shared **Postgres** that is simpler to run on Railway than on Vercel’s data products  
4. Preview/prod require a dedicated API separate from Next Route Handlers  

Until then: keep API in **Next.js Route Handlers** on Vercel.

## Env & secrets

- All LLM keys and DB URLs live in host env (see `web/.env.example`)  
- Never commit `.env` or expose keys to the browser  

## Submission link

- **Primary:** Vercel production URL  
- **Secondary:** Railway URL only if a backend was deployed (not required for mentors to open the engine)  
