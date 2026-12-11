# Phase 0.2–0.4 — Source Mix, Window & Permission Checks

**Status:** Locked for Wave 1 (adapt if a source fails access)

---

## Date window & category focus (0.3)

| Dimension | Decision |
|---|---|
| **Published window** | 1 Jan 2023 → collection date (prefer last 24 months when volume allows) |
| **Geography** | India-focused home services; exclude clearly non-India context |
| **Core categories** | Deep cleaning / home cleaning, AC / appliance, plumbing / electrician, salon / beauty at home, pest control (if present) |
| **Exclude category** | Quick-service housekeeping / InstaHelp-style as primary focus (aligns with brief’s anchor exclusion); may keep as context only if clearly labelled |
| **Languages** | English + Hinglish; retain original text; flag translations |

---

## Source shortlist (minimum 3–5 classes)

| source_id (planned) | Source class | Platform / example | Why included | Planned access method | Permission check | Status |
|---|---|---|---|---|---|---|
| SRC-APP-IOS | app_review | Apple App Store — Urban Company | Post-service expectations, ratings + text | Manual copy from public listing | Public reviews; manual excerpt only | **pass** |
| SRC-APP-ANDROID | app_review | Google Play — Urban Company | Same; often more volume | Manual / permitted public pages | Public reviews; manual excerpt only | **pass** |
| SRC-TRUSTPILOT | complaint_review | Trustpilot (UC / home services) | Longer complaint narratives | Manual from public profile pages | Public pages only | **pass** |
| SRC-COMPLAINT | complaint_review | Public consumer complaint forums (e.g. Mouthshut, consumer forums) | Failure + follow-up language | Manual from public threads | Public only; no login scrapers | **pass** (per-thread check) |
| SRC-REDDIT | reddit | r/india, city subs, household threads | Workarounds, neighbours, WhatsApp, local pros | Manual from public threads (no logged-in-only) | Public Reddit HTML/JSON as permitted | **pass** |
| SRC-YOUTUBE | youtube | Comments on home cleaning / AC / salon videos | Need triggers; “who do you call” talk | Manual from public comments | Public comments only | **pass** (light volume) |
| SRC-SOCIAL | social | Public X/Twitter or Instagram posts (if reachable without login) | Short-form sentiment + alternatives | Manual; only if public without login | **conditional** — exclude if login wall | **pass_or_exclude** |
| SRC-EARNINGS | company_disclosure | UC shareholder letters / earnings transcripts (public) | Business context only — not customer voice | Manual from public IR / filings | Public disclosures | **pass** |

### Deferred / excluded up front

| Source | Reason |
|---|---|
| Logged-in Urban Company website or app | **Hard exclude** (brief + architecture) |
| Private WhatsApp / friend forwards | Not public; out of scope |
| Paywalled articles | Access limitation |
| Aggressive automated scrapers against ToS | Not permitted |

---

## Permission checklist (per source before Wave 1 collect)

For each source row in the register, confirm:

1. Content is publicly visible without UC login  
2. Access method is manual copy or other explicitly permitted path  
3. Query / selection rule is written (so sampling bias can be discussed)  
4. Exclusion reasons will be logged for screened-out items  

---

## Coverage target (Wave 1)

- ≥ **3** customer-voice source classes with included items  
- ≥ **1** company_disclosure item set (separate channel)  
- Prefer diversity over raw N; report actual funnel counts  
