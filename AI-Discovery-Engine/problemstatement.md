# AI Discovery Engine — Problem Statement

## Context

Urban Company wants to **increase the percentage of customers who book another service within 90 days of a completed booking**.

Customers who return matter: about **84% of Urban Company's net transaction value** comes from repeat customers. Yet after a booking is completed, many customers never come back — and the Consumer Growth team does not know what separates returners from one-time bookers.

Before any solution can be proposed, the underlying user problem must be **discovered from evidence**, not assumed.

---

## The Problem This Engine Solves

Product and growth teams currently lack a scalable, evidence-backed way to understand **why customers do or do not book again** after a completed home service.

Available public feedback is scattered across App Store / Play Store reviews, Trustpilot, complaint forums, Reddit, social media, YouTube comments, and company disclosures. Manually reading this corpus does not scale. Naive sentiment analysis and review summaries also fall short: they do not quantify opportunity areas, compare them against the 90-day repeat metric, or account for bias (loud unhappy customers vs. silent churners who leave no trace).

**Without a discovery system that gathers, themes, quantifies, and validates insights from public conversations, opportunity selection for retention remains guesswork.**

---

## Goal

Build an **AI-powered discovery engine** that analyzes public user feedback at scale and surfaces opportunity areas that could influence:

> **Share of customers who complete another booking within 90 days of a completed (anchor) booking**

The engine must go beyond summarization. It should help **identify, quantify where possible, and compare** potential opportunity areas tied to that metric.

---

## Questions the Engine Must Help Answer

- What do customers expect once a booking is complete?
- How do they decide that a home service is needed, and when?
- Who or what do they turn to when they need the same kind of service again, or a different one?
- How do customers describe why they did or did not book again, in their own words?
- What do they do outside the app: local providers, neighbours, family, WhatsApp groups?
- What separates customers who return from customers who do not, in their own accounts?
- How do these patterns differ by service category, city, household type, and how the customer first found Urban Company?
- What unmet needs emerge consistently across conversations?

---

## Scope

### In scope

- Public sources only (permitted access):
  - App Store and Play Store reviews
  - Trustpilot and consumer complaint forums
  - Reddit (Indian city / household communities)
  - Social media conversations about home services
  - YouTube comments on home-service and cleaning videos
  - Urban Company public shareholder letters and earnings-call transcripts
  - Other publicly available conversations about booking home services in India
- Gathering → theme identification → insight generation → opportunity comparison
- Explicit handling of bias (negative over-representation; silent non-returners)
- Validation of insight quality (golden set, agreement rate, rejected/corrected AI outputs)
- Deployable web app: **Vercel** front end; **Railway** backend only if persistence or batch jobs require it

### Out of scope

- Scraping logged-in Urban Company pages or the app
- Proposing discounts, coupons, memberships, pricing changes, or changes to professional pay/management
- Building the final retention MVP (that is a later stage; this engine feeds problem definition)

---

## Success Criteria

The discovery engine is successful if it:

1. Can be **tested end-to-end** via a publicly shareable URL (deployed on **Vercel**; backend on **Railway** only if required)
2. Demonstrates how data is gathered, themes are identified, insights are generated, and quality is validated
3. Produces opportunity areas that can be **compared** for potential impact on the 90-day repeat metric
4. Accounts for known biases in public feedback
5. Feeds an **AI Evidence Log** covering:
   - Sources and volume analysed
   - A golden set of ~20 hand-labelled items, engine agreement rate, and failure cases
   - 2–3 places where AI output was rejected or corrected, and why

---

## Deployment

| Surface | Host | Role |
|---|---|---|
| Discovery engine UI / workflow | **Vercel** | Public, mentor-testable front end and (where possible) serverless API routes |
| API, long-running jobs, DB (if needed) | **Railway** | Optional backend for persistence, batch AI coding, or work that does not fit Vercel serverless limits |

Prefer a Vercel-only path when the corpus and AI calls fit serverless constraints. Add Railway when a persistent store, longer AI batch jobs, or a dedicated API is required.

---

## Constraints

- Use only sources you are permitted to access
- AI-native stack of choice (Claude, GPTs, Agents, etc.), delivered as a **web app** on Vercel (+ Railway if required)
- Secrets (API keys, DB URLs) live in Vercel / Railway env vars — never in the client bundle
- Insights must support later primary research and problem definition — not replace them
- Solution thinking that follows from this engine must work from the **customer's side**

---

## Downstream Use

Output from this engine informs:

1. Business metric decomposition into product outcomes and behaviors
2. Choice of target segment and opportunity area for user interviews
3. Problem definition (root cause, workarounds, user value, business case)
4. Design of an AI-native MVP aimed at the discovered problem
