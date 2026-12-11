# AI Discovery Engine — Edge Cases

Corner scenarios the engine must handle without inventing facts, overstating prevalence, or breaking the Part 1 evidence contract.

**Default rule:** if the public item does not explicitly support a claim, store `unknown` / require researcher review — never guess.

---

## 1. Identity & Brand Attribution

| ID | Situation | Required behavior |
|---|---|---|
| I1 | Post does not say whether the author used Urban Company | Keep brand/customer relationship `unknown`; do not count as a UC customer |
| I2 | Post names a competitor or “local guy” only | Code as non-UC / alternative channel if stated; do not rebrand as UC evidence |
| I3 | Post says “UrbanClap” / old brand / typo / abbreviation | Map to UC only when clearly the same company; note original wording in excerpt |
| I4 | Author is likely a service professional, not a customer | Flag role as professional / unknown; exclude from customer-need themes or label separately |
| I5 | Author is a marketer, SEO farm, or promotional account | Exclude or quarantine; record exclusion reason in source funnel |
| I6 | Thread mixes customer, pro, and bystander replies | Preserve reply context; code each excerpt with speaker role when known |

---

## 2. Repeat Booking & 90-Day Metric

| ID | Situation | Required behavior |
|---|---|---|
| R1 | Bad (or good) service described; no later behavior | Code the experience if relevant; `booking_or_repeat_status = unknown` |
| R2 | Author says they never booked again | Record as **self-reported non-return**; keep stated time window; do not generalize to all non-returners |
| R3 | Author says they booked again | Record as **self-reported repeat**; do **not** assume it was within 90 days unless timing is explicit |
| R4 | Author says “next month” / “after Diwali” / vague timing | Store timing as stated; mark 90-day fit as `unknown` / `insufficient_timing` |
| R5 | Author completed a redo, warranty visit, or refunded booking | Do not treat as a successful repeat for the business metric framing; note outcome type |
| R6 | Author is silent (never posted after first use) | Cannot be observed in public data; show as evidence **gap**, not as confirmed churn |
| R7 | Synthesis implies a customer-level repeat rate from post counts | Block / rewrite; counts are analyzed public items only |

---

## 3. Content Quality & Ambiguity

| ID | Situation | Required behavior |
|---|---|---|
| C1 | Star rating only; no explanatory text | Keep as rating-only evidence; do not invent need/reason |
| C2 | Sarcasm, irony, or meme language | Mark uncertain; force researcher review; do not confident-code |
| C3 | Mixed review (praise + complaint in one item) | Allow multiple codes; do not collapse to a single sentiment opportunity |
| C4 | Very short / emoji-only / “ok” / “waste” | Low-information flag; limited use in themes without richer siblings |
| C5 | Non-English or code-mixed (Hinglish) text | Retain original text; if translating, flag paraphrase/translation separately |
| C6 | Screenshot transcript or OCR noise | Note quality limits; avoid over-coding garbled spans |
| C7 | Off-topic comment under a home-service video | Exclude or mark irrelevant; do not force journey codes |
| C8 | Creator/video caption treated as customer testimony | Separate creator content from commenter evidence |

---

## 4. Metadata, Segments & Inference

| ID | Situation | Required behavior |
|---|---|---|
| M1 | City, household type, category, or discovery channel absent | Store `unknown`; do not infer from username, avatar, language, or stereotypes |
| M2 | City implied (“in BLR”) or slang | Accept only if researcher judges it explicit enough; else `unknown` |
| M3 | Category ambiguous (“cleaning” could be many SKUs) | Use coarsest supported category or `unknown` |
| M4 | Segment cell has 1–2 items | Suppress or heavily caveat comparison; no “pattern by city/category” claim |
| M5 | AI fills missing demographics to “help” | Reject; log as correction example if it happens |
| M6 | Date missing or platform shows relative time only (“2y ago”) | Store best available + uncertainty; `published_at = unknown` if unusable |

---

## 5. Duplicates, Virality & Volume Distortion

| ID | Situation | Required behavior |
|---|---|---|
| D1 | Exact duplicate imports | Flag; single include disposition; keep provenance of copies |
| D2 | Near-duplicate / copy-paste across platforms | Flag cross-post; report unique-item counts in footprints |
| D3 | Viral quote repeated by many users | Do not treat N reposts as N independent customers |
| D4 | Same person posting multiple times in a thread | Link if obvious; avoid double-counting one story in theme volume |
| D5 | Template complaint / review-farm wording | Flag low authenticity; exclude or down-weight in comparison |

---

## 6. Source Access, Permissions & Collection

| ID | Situation | Required behavior |
|---|---|---|
| S1 | Platform terms prohibit collection/reuse | Do not collect; log source as excluded with reason |
| S2 | Source requires login (including UC app / logged-in pages) | **Hard block**; out of scope |
| S3 | Paywalled or geo-blocked page | Exclude; record access limitation |
| S4 | URL dies or content edited after collection | Keep collected excerpt + collection date; note locator may be stale |
| S5 | Search API returns unstable/incomplete results | Document sampling method; do not claim completeness |
| S6 | Researcher pastes private WhatsApp / friend chat | Reject for store unless it is already public and permitted; prefer public-only corpus |
| S7 | Company shareholder letter / earnings transcript | Label `company_disclosure`; never as customer voice |

---

## 7. AI Coding Failures

| ID | Situation | Required behavior |
|---|---|---|
| A1 | AI invents a causal story not in the excerpt | Reject/rewrite; keep original + reason for Evidence Log |
| A2 | AI conflates sentiment with opportunity | Keep sentiment separate; opportunity needs need/workaround/return context |
| A3 | AI marks repeat/non-return without a statement | Force `unknown`; correction logged |
| A4 | AI merges two different journeys into one theme summary | Split or reject; require per-evidence IDs |
| A5 | AI cites wrong `evidence_id` | Fail validation; do not publish claim |
| A6 | Model timeout / partial JSON on Vercel serverless | Retry once; if persistent, queue to Railway batch; mark items `pending` |
| A7 | Model returns empty or malformed schema | Do not write blank codes as approved; keep `ai_draft` / error state |
| A8 | Prompt injection inside a review text | Ignore instruction-like user content; code only as evidence text |
| A9 | Batch job codes unreviewed items into “final findings” | Pipeline must keep `ai_draft` until human review |

---

## 8. Bias, Synthesis & Opportunity Comparison

| ID | Situation | Required behavior |
|---|---|---|
| B1 | Corpus is overwhelmingly negative complaints | Show source mix; seek other classes; state selection bias on every card |
| B2 | Only one source class supports a theme | Flag single-source fragility |
| B3 | Theme has no counterevidence searched | Record “counterevidence not found / not yet sought”; do not imply unanimity |
| B4 | Researcher confirmation bias toward a favorite solution | Require multiple candidates + counterevidence + codebook change log |
| B5 | Opportunity ranked only by mention volume | Rubric must include researchability and metric link; volume ≠ prevalence or impact |
| B6 | Silent non-returners used as if measured | Forbidden; list as interview recruitment gap instead |
| B7 | Positive reviews ignored because “less useful” | Include positive/neutral where available; note what returners say they valued |

---

## 9. Privacy, PII & Public Sharing

| ID | Situation | Required behavior |
|---|---|---|
| P1 | Excerpt contains phone, address, email, full name | Redact in store/export; keep only what is needed |
| P2 | Handle / profile needed to revisit source | Prefer public URL; minimize displaying handles on mentor-facing pages |
| P3 | Sensitive incident (abuse, safety, medical) | Minimize detail; careful coding; exclude from flashy UI quotes if harmful |
| P4 | Evidence Log set to “anyone with link” | Scrub PII before publish; no API keys; no private notes |
| P5 | Mentor open mode can hit write/admin APIs | Lock writes; read-only public path on Vercel |

---

## 10. Golden Set & Validation

| ID | Situation | Required behavior |
|---|---|---|
| G1 | Golden-set item is too ambiguous for any label | Allow `uncertain` / `unknown`; disagreement is expected and documented |
| G2 | Human and AI disagree on one dimension only | Report agreement **by dimension**, not one blended vanity score |
| G3 | Golden set skewed to one source/theme | Restratify if possible; disclose skew |
| G4 | Fewer than ~20 labelable items | Report actual N; do not pad with junk items |
| G5 | Correction examples are trivial typos only | Prefer substantive overclaim corrections for the Evidence Log |

---

## 11. Product / Workflow UX

| ID | Situation | Required behavior |
|---|---|---|
| U1 | User tries to filter by city when almost all are `unknown` | Show empty/caveat state; do not invent values |
| U2 | Theme opened with broken/missing evidence links | Block publish; show “unlinked claim” error |
| U3 | Import CSV with missing required columns | Reject row with clear error; do not silent-default false facts |
| U4 | Double-submit import creates duplicates | Idempotency / dedup on locator+excerpt hash |
| U5 | Researcher marks item excluded after it powered a theme | Theme footprint must refresh; drop or requalify claim |
| U6 | Empty corpus / zero reviewed items | Disable opportunity export; show setup checklist |

---

## 12. Deployment (Vercel / Railway)

| ID | Situation | Required behavior |
|---|---|---|
| H1 | Vercel serverless timeout mid-batch coding | Mark remaining items `pending`; move batch to Railway or chunk requests |
| H2 | Railway API down; Vercel UI up | Read-only degraded mode if cache/DB readable; clear banner; no fake AI results |
| H3 | Env var missing in prod (`DATABASE_URL`, LLM key) | Fail health check; do not ship empty successful-looking pages |
| H4 | Preview and production DBs diverge | Document which URL mentors must use (production only for submission) |
| H5 | CORS / wrong Railway URL in Vercel env | Explicit API error in UI; no silent empty lists |
| H6 | Cold start makes first AI call slow | Loading/pending states; no duplicate re-fire without user intent |
| H7 | Vercel-only deploy without Railway but corpus grows large | Re-evaluate Phase 0 decision; add Railway before batch reliability breaks |

---

## 13. Metric & Narrative Misuse (guardrails)

| ID | Situation | Required behavior |
|---|---|---|
| N1 | Deck text: “X% of customers churn because…” from this engine | Forbidden; rephrase as public-item hypothesis |
| N2 | Engine output treated as final problem definition | Handoff as hypotheses for Parts 2–3 only |
| N3 | Discount/coupon recommended as “insight” | Out of scope for solution framing from this project’s constraints |
| N4 | Company KPI quoted as if measured by the engine | Separate company disclosure context from customer evidence |

---

## Quick Decision Tree

```
Does the excerpt explicitly state it?
  ├─ YES → code it; link evidence_id
  └─ NO  → is it required for a claim?
            ├─ YES → mark unknown / exclude claim
            └─ NO  → omit field; do not infer

Is the author clearly a UC customer?
  ├─ YES → may use in UC-customer themes
  ├─ NO  → competitor/local/other as stated
  └─ UNSURE → unknown (I1)

Is repeat timing clear for ~90 days?
  ├─ YES → code self-reported repeat/non-repeat with timing
  └─ NO  → unknown / insufficient_timing (R3–R4)
```

---

## Related Docs

- `problemstatement.md`
- `architecture.md`
- `implementation.md`
- `../PRD.md` (§10 Edge Cases)
- `../GraduationProject3.md`
