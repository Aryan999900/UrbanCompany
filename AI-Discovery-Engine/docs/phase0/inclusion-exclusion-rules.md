# Phase 0.5 — Inclusion / Exclusion Rules

Apply at **screening** (source funnel) and again before an item supports a **finding**.

---

## Include when all are true

1. Content is about **home services in India** (booking, pros, cleaning, AC, salon-at-home, plumbing, etc.) **or** is a labelled **company disclosure** for business context  
2. Access was **public** and **permitted** (see source-mix permission check)  
3. There is enough text (or a rating-only item explicitly kept as rating-only) to store a meaningful excerpt  
4. Provenance can be filled: source class, platform, locator or manual ref, collected_at, access_method  

## Exclude (with reason code)

| Code | Rule |
|---|---|
| `EX-LOGIN-UC` | From logged-in UC pages or the UC app |
| `EX-PRIVATE` | Private messages, emails, non-public chats |
| `EX-TOS` | Collection would violate platform terms / requires unauthorized scraping |
| `EX-NON-INDIA` | Clearly non-India home-service context |
| `EX-OFFTOPIC` | Not about home services / booking / household service decisions |
| `EX-SPAM` | Ads, bots, SEO farms, promo spam |
| `EX-PRO-ONLY` | Pure professional acquisition spam with no customer journey signal (optional keep if tagged role=pro for separate analysis) |
| `EX-DUPLICATE` | Exact/near duplicate already included (disposition = exclude copy) |
| `EX-NO-CONSENT-REUSE` | Source forbids reuse in this form |
| `EX-INSTAHELP-PRIMARY` | Item is only about quick housekeeping / InstaHelp and adds no cross-category journey signal (optional soft exclude) |

## Coding rules (not exclusion, but mandatory)

- Missing city / household / category / discovery / repeat → `unknown` (never inferred)  
- Sentiment ≠ opportunity  
- Company disclosures never coded as customer testimony  
- Unreviewed AI output cannot appear in final themes  

## PII minimization

- Redact phone, email, address, full name in stored excerpts when not required  
- Prefer public URL + `evidence_id` over displaying handles on mentor-facing views  
