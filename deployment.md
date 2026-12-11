# Deploy AI Discovery Engine on Vercel

**Primary host:** Vercel (Next.js UI + Route Handlers)  
**Railway:** not required for Part 1 mentor demos  
**Repo:** [github.com/Aryan999900/UrbanCompany](https://github.com/Aryan999900/UrbanCompany)  
**App directory:** `AI-Discovery-Engine/web`  
**Production URL:** [https://web-delta-topaz-48.vercel.app](https://web-delta-topaz-48.vercel.app)  
**Vercel project:** `out-of-time/web`

---

## Before you start

1. GitHub account with access to `Aryan999900/UrbanCompany`
2. [Vercel](https://vercel.com) account (sign in with GitHub)
3. Optional: a Groq API key if you want live AI coding on the deployed site  
   (read-only browsing of the seeded Groq-1000 corpus works without a key)

---

## 1. Import the project

1. Open [vercel.com/new](https://vercel.com/new)
2. **Import** the `UrbanCompany` GitHub repository
3. Configure the project:

| Setting | Value |
|---|---|
| **Framework Preset** | Next.js |
| **Root Directory** | `AI-Discovery-Engine/web` ← click *Edit*, set this |
| **Build Command** | `npm run build` (default) |
| **Output Directory** | leave default (Next.js) |
| **Install Command** | `npm install` (default) |

4. Do **not** deploy yet if you still need to add env vars — open **Environment Variables** first (step 2), then Deploy.

---

## 2. Environment variables

In the Vercel project → **Settings → Environment Variables**, add at least:

| Name | Example / notes | Required? |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | `https://your-project.vercel.app` (set after first deploy, or update then redeploy) | Recommended |
| `GROQ_API_KEY` | Groq console key (server-only; never `NEXT_PUBLIC_`) | Optional for browse-only |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Optional (has default) |
| `GROQ_RPM` | `30` | Optional |
| `GROQ_TPM` | `8000` | Optional |
| `GROQ_RPD` | `1000` | Optional |
| `GROQ_TPD` | `200000` | Optional |
| `CODING_CHUNK_SIZE` | `8` | Optional |
| `ALLOW_STORE_RESET` | `false` for public mentor links | Recommended |
| `RESEARCHER_PASSCODE` | Optional; if unset, production write APIs stay locked | Optional |

Apply variables to **Production** (and Preview if you use PR previews).

Full template: `AI-Discovery-Engine/web/.env.example`.

**Do not** paste local `.env` into the repo. Secrets live only in Vercel.

---

## 3. Deploy

1. Click **Deploy**
2. Wait for the build to finish
3. Open the production URL Vercel shows (e.g. `https://urban-company-….vercel.app`)
4. Set `NEXT_PUBLIC_APP_URL` to that URL and **Redeploy** if you skipped it earlier

---

## 4. Smoke-check the live site

Open these paths on production:

| Path | Expect |
|---|---|
| `/` | Home — **1,000** total evidence (Groq-coded corpus) |
| `/coverage` | Source mix / funnel |
| `/evidence` | List + search/filter |
| `/coding` | Coding status (heuristic if no Groq key) |
| `/themes`, `/opportunities`, `/brief` | Synthesis from reviewed Wave 1 set |
| `/evidence-log` | Golden set / quality log |
| `/api/health` | JSON `ok: true`, `corpus: "wave2-groq-1000"` |

---

## 5. How data works on Vercel

- Seed corpus is committed under `AI-Discovery-Engine/web/src/data/` (Groq-coded **1,000** items).
- On first boot the app copies seed into a writable store (`/tmp` on Vercel).
- **File store on Vercel is ephemeral** — writes (new imports, coding runs, reviews) can reset on cold starts. Fine for demos; use Postgres later if you need durable mentor edits.
- Keep `ALLOW_STORE_RESET=false` in production so visitors cannot wipe the demo store via API.

---

## 6. Redeploy after code changes

```bash
git add -A
git commit -m "Your message"
git push origin main
```

Vercel rebuilds Production automatically from `main` (if that integration is enabled).

Or use the Vercel dashboard → **Deployments → Redeploy**.

---

## 7. Optional: custom domain

1. Vercel project → **Settings → Domains**
2. Add your domain and follow DNS instructions
3. Update `NEXT_PUBLIC_APP_URL` to the custom domain and redeploy

---

## 8. What mentors should use

| Link | Purpose |
|---|---|
| **Vercel production URL** | Primary Part 1 submission / testable engine |
| Railway | Not needed unless you later add an always-on worker or Postgres |

---

## Troubleshooting

| Issue | Fix |
|---|---|
| Build fails / wrong app | Confirm **Root Directory** is `AI-Discovery-Engine/web` |
| Empty or wrong corpus | Ensure `src/data/evidence.json` is the Groq-1000 seed; redeploy |
| AI coding 401/429 | Check `GROQ_API_KEY` on Vercel; Groq free-tier TPD/TPM caps still apply |
| Timeout on `/api/coding/run` | Lower `CODING_CHUNK_SIZE` or run coding locally; Railway only if batches must be always-on |
| Secrets in client | Never prefix LLM keys with `NEXT_PUBLIC_` |

---

## Quick checklist

- [x] GitHub repo connected to Vercel (`Aryan999900/UrbanCompany` → `main`)  
- [x] Root Directory = `AI-Discovery-Engine/web`  
- [x] Env vars set (`NEXT_PUBLIC_APP_URL`, `ALLOW_STORE_RESET=false`; Groq key optional)  
- [x] Production deploy green — https://web-delta-topaz-48.vercel.app  
- [x] `/` shows ~1,030 evidence items (1,000 Groq + 30 Wave 1 reviewed)  
- [x] `/api/health` returns `ok: true` (`corpus: "wave2-groq-1000-plus-wave1-reviewed-30"`)  
- [x] Share the **Vercel production URL** as the Part 1 link  
- [x] Mentor tour `/walkthrough` · one-slide `/slide` · Evidence Log `/evidence-log`  
