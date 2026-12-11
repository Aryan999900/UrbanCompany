# PRD: Urban Company Customer Discovery Engine (Part 1)

| | |
|---|---|
| **Product** | AI-Powered Customer Discovery Engine |
| **Reference context** | Urban Company, Consumer Growth Team; graduation project brief, Part 1 |
| **Document status** | Draft v1.0 |
| **Date** | 10 December 2026 |
| **Type** | Research workflow and analyst-facing evidence workspace; implementation may use AI tools, agents, or automation |
| **Guiding principle** | *Evidence before explanation.* Every reported theme and opportunity must be traceable to permitted public evidence, with uncertainty and sampling bias visible. |

---

## 1. Executive Summary

Urban Company wants to increase the share of customers who complete another service booking within 90 days of a completed booking. The assignment does not provide the underlying customer problem. Before proposing a product solution, the team needs a repeatable way to examine public conversations about home services, find possible reasons customers return or do not return, and compare opportunity areas without mistaking visible complaints for the whole customer experience.

This product is an **analyst-facing AI discovery workflow**. It collects or imports permitted public material, records source and sampling context, extracts relevant evidence, groups and compares themes, and produces a reviewable opportunity brief. Analysts can inspect the underlying excerpts, correct AI labels, and record where the system failed. The workflow must make clear that public posts are self-selected and that non-returners often leave no public trace.

The engine supports the discovery work in Part 1. It does **not** decide the final customer problem, replace the business-metric decomposition or user interviews in later parts, or prescribe the customer-facing MVP. The brief does not require a chatbot or a RAG implementation. Those are possible technical choices only if they serve this evidence workflow.

---

## 2. Problem Statement

The Consumer Growth team knows the desired outcome—more customers completing another service within 90 days—but does not yet know what customer needs, situations, or workarounds distinguish returners from non-returners. Public feedback is fragmented across app reviews, complaint sites, forums, social platforms, video comments, and company disclosures. Reading it manually is slow; generic AI summaries can flatten differences, invent context, or overstate how representative public posts are.

The gap is **a transparent, evidence-linked workflow that helps a researcher discover, compare, and validate customer opportunity areas from permitted public sources at scale**.

The unit of analysis is a public item or a clearly defined excerpt from one item, not an inferred individual customer journey. Unless the public item explicitly says otherwise, the system must not claim that its author booked, completed, repeated, or did not repeat a service.

---

## 3. Why This Product Would Work

### 3.1 The assignment calls for discovery, not a preselected problem

Part 1 explicitly asks the fellow to discover the underlying user problem before proposing a solution. An evidence workflow keeps the research question open and gives the researcher a way to compare multiple possible explanations rather than selecting the first plausible theme.

### 3.2 Relevant conversations are distributed across source types

The brief names App Store and Play Store reviews; review and complaint sites; Reddit city and household communities; social media; YouTube comments on home-service and cleaning videos; Urban Company's public shareholder letters and earnings-call transcripts; and other publicly available conversations about Indian home services. These sources can reveal different moments in the journey, but access, context, and the type of evidence differ by source.

### 3.3 Evidence links and analyst correction make AI output reviewable

Theme labels and summaries are useful only when a researcher can return to the source material, check whether the wording supports the claim, and correct an error. The engine therefore treats AI output as a draft for review, not as a finding by itself.

### 3.4 Bias handling is part of the product

People who post publicly may be unusually happy, unhappy, or motivated to complain. Customers who never return may say nothing publicly. The engine cannot remove those biases from public data. It can document the source mix, avoid interpreting post counts as customer prevalence, flag when repeat behavior is unknown, and show where evidence is missing.

### 3.5 It supports the next research decisions without making them

The output should help the fellow decide what to examine in the metric decomposition and primary research. It should not treat public-source patterns as proof of causality or as a substitute for interviews with people who did and did not return.

---

## 4. Alternatives and Product Positioning

| Alternative | What it does well | Where it falls short for this use case |
|---|---|---|
| Manual review of public posts | Human judgment; direct contact with source material | Slow to compare many items consistently; difficult to audit coding decisions and source coverage |
| Search engines and platform search | Useful for locating public material | Results vary by platform and query; no shared coding scheme, deduplication, or evidence synthesis |
| Generic AI summarization | Fast summaries of supplied text | Can omit context, merge distinct experiences, invent causal explanations, or hide sampling bias unless the workflow constrains and checks it |
| Sentiment analysis | A rough positive/negative signal | Sentiment alone does not explain need, decision context, workaround, or why a customer might book again |
| Full social-listening suite | Broad monitoring and dashboards | May be costly or inaccessible for a time-bounded project; may optimize for volume or sentiment rather than traceable customer opportunity evidence |

### Differentiation (the wedge)

1. **Evidence-first:** each coded item retains source, date, URL or permitted locator, source type, and relevant excerpt.
2. **Journey and behavior context:** the analysis looks for expectations, service need, decision triggers, alternatives, repeat intent, and barriers—not sentiment alone.
3. **Comparisons with caveats:** themes can be compared by source, service category, city, household type, and acquisition context only when the source actually supports those labels.
4. **Visible uncertainty:** unknown values remain unknown; source counts are not presented as customer-level rates.
5. **Human correction is captured:** the evidence log records hand labels, agreement, disagreements, and examples of AI output rejected or corrected.

---

## 5. Users and Research Jobs

The project brief does not specify a production owner or separate end-user groups. The following roles are working hypotheses for designing the workflow; confirm them with the fellow or mentor before implementation.

### 5.1 Primary user: Product fellow / researcher

Needs to inspect a broad set of public conversations, identify promising patterns, compare their evidence, and prepare a defensible summary for later user research.

- **Job:** “Help me see what customers say they expected, needed, chose, and did next, while letting me verify every claim.”
- **Pain:** evidence is scattered; public data is biased; AI summaries can sound certain without showing their basis.
- **Need:** a searchable evidence set, transparent coding, comparable opportunity candidates, and explicit unknowns.

### 5.2 Secondary user: Mentor or reviewer

Needs to understand how the engine worked, what it analyzed, how reliable the coding was, and where the fellow overruled AI output.

- **Job:** “Let me inspect the research trail and judge whether the opportunity claims follow from the evidence.”
- **Need:** reproducible source counts, a hand-labeled golden set, agreement results, correction examples, and accessible supporting artifacts.

### 5.3 Pain-point summary

| # | Pain point | Severity hypothesis | Product response |
|---|---|---|---|
| 1 | Relevant public material is scattered across sources | High | Source register, collection/import workflow, and coverage view |
| 2 | AI summaries can lose context or overstate causes | High | Evidence-linked claims, structured coding, confidence/unknown fields, analyst review |
| 3 | Negative posts can dominate the visible sample | High | Source-mix reporting and explicit self-selection caveats |
| 4 | Non-returners are largely invisible in public posts | High | Mark repeat status unknown unless stated; show evidence gaps and interview questions |
| 5 | Themes are hard to compare consistently | Medium | Shared codebook, deduplication, category comparisons, and a hand-labeled quality set |

---

## 6. Goals, Non-Goals, and Success Metrics

### 6.1 Goals

1. Help a researcher gather or import permitted public evidence from multiple source types named in the brief.
2. Preserve enough provenance and context for each reported observation to be checked.
3. Identify and compare possible customer needs, decision contexts, workarounds, and return / non-return explanations.
4. Make unknowns, source coverage, and public-post selection bias visible in every synthesis.
5. Demonstrate the workflow end to end, including data collection, analysis, theme identification, insight generation, and quality validation.
6. Produce the Part 1 AI Evidence Log inputs: sources and volume analyzed; approximately 20 hand-labeled items and engine agreement; and 2–3 rejected or corrected AI outputs with reasons.

### 6.2 Non-Goals (explicitly out of scope)

- Building the customer-facing repeat-booking solution or a deployed Part 5 MVP.
- Determining the full business-metric decomposition required by Part 2.
- Conducting the 5–6 primary user interviews required by Part 3.
- Claiming that public post counts estimate the percentage of Urban Company customers with a need or behavior.
- Inferring that an author is an Urban Company customer, service professional, repeat customer, or non-returner unless their public statement supports that classification.
- Scraping logged-in Urban Company pages or the Urban Company app.
- Circumventing access controls, platform restrictions, or source terms. Do not collect material unless its access method is permitted.
- Sending messages, engaging with authors, or taking actions on behalf of a user.
- Automatically selecting the final problem statement, product concept, or business decision without analyst review.
- Building a chatbot as an end in itself. Chat is optional and only justified if it improves the research workflow.

### 6.3 Success Metrics

These are proposed product-quality measures for the Part 1 workflow, not business targets supplied by the brief. Report the actual numerator, denominator, sample size, and source mix. Do not imply statistical representativeness.

**Evidence quality**

| Metric | Definition | Initial acceptance criterion |
|---|---|---|
| Provenance completeness | Share of analyzed items with source type, date or date-unknown marker, URL/locator, collection method, and item ID | 100% of items used to support a finding |
| Claim traceability | Share of substantive synthesis claims linked to one or more reviewable evidence IDs | 100% of claims in the final opportunity brief |
| Unsupported-claim rate | Share of reviewed AI-generated claims not supported by linked evidence | Report on the hand-labeled set; every unsupported claim corrected or removed before synthesis |
| Duplicate handling | Share of detected duplicates or near-duplicates flagged and dispositioned | All flagged items receive a recorded include/exclude/merge decision |

**Analysis quality**

| Metric | Definition | Initial acceptance criterion |
|---|---|---|
| Golden-set agreement | Exact agreement between engine and researcher labels on approximately 20 hand-labeled items, reported by label dimension and overall | Report counts and disagreements; review every disagreement. Do not hide low agreement behind one blended score. |
| Correction coverage | Number of examples where AI output was rejected or corrected, with the original output, evidence, and reason retained | At least 2 and typically 2–3 examples documented, as required by the brief |
| Unknown-label discipline | Share of unsupported city, household, category, acquisition, or repeat-status fields left unknown rather than guessed | 100% in audited sample |
| Opportunity evidence coverage | Each candidate opportunity has a defined need/context, supporting evidence IDs, counterevidence or limitations, and a rationale for further investigation | 100% of candidates shown to the researcher |

**Workflow usefulness**

| Metric | Definition | Initial acceptance criterion |
|---|---|---|
| Source mix visibility | Source inventory includes source type, volume analyzed, date range where available, access method, and exclusions | Complete for all sources included in the evidence set |
| Researcher review completion | Share of items or claims marked reviewed, corrected, excluded, or pending | Report status; no unreviewed AI output appears as a final finding |
| Opportunity comparison completeness | Candidate areas compared with the same fields and caveats | Every candidate in the final shortlist |

No target is set for a particular number of posts or a positive model-agreement percentage beyond the brief's approximately 20-item hand-labeled set. Choose feasible volume after checking permitted access and report it transparently. A small public sample can establish hypotheses, not prevalence.

---

## 7. Product Scope

### 7.1 Source coverage and access rules

The researcher may select from the source classes named in the project brief. Actual source availability, access method, terms, and useful date range must be checked before collection. The workflow should support manual import or permitted public access paths; it must not depend on unauthorized scraping.

| Source class | Example material | Required handling |
|---|---|---|
| App Store and Play Store reviews | Public reviews of home-service applications | Record app, review date if available, rating if available, and source locator; do not infer repeat behavior from rating alone |
| Review and complaint sites | Public reviews and complaint narratives | Capture source context and whether the content is a complaint, review, resolution update, or unknown |
| Reddit and household/city communities | Public discussion of home services in Indian city or household communities | Record subreddit/community and thread context where permitted; preserve reply context when it changes meaning |
| Social media | Public posts about booking home services | Use only permitted public access; record platform and query/sample method |
| YouTube comments | Comments on home-service and cleaning videos | Record video topic/context and comment date where available; avoid treating creator content as customer testimony |
| Company disclosures | Public shareholder letters and earnings-call transcripts | Separate company statements from customer voice; use for business context, not as customer-level evidence |
| Other public conversations | Additional public discussion relevant to Indian home services | Document why the source is relevant and the method used to access it |

**Access gate:** before collecting from a source, the researcher records the source, access path, permission/terms check, and collection date. If access is restricted or unclear, exclude it and record the exclusion. Never scrape logged-in Urban Company pages or the app.

### 7.2 Research questions supported

The engine helps the researcher answer the questions below. It must distinguish direct statements from inferred interpretations.

- What do customers expect after a booking is complete?
- How do people decide a home service is needed, and when?
- What do they turn to for the same or a different service next time?
- How do people describe why they did or did not book again, in their own words?
- What happens outside the app: local providers, neighbors, family, or WhatsApp groups?
- What unmet needs recur across conversations?
- How do patterns vary by service category, city, household type, or first-discovery channel when those details are actually present?
- What remains unknown because the author does not describe their booking history or subsequent behavior?

### 7.3 Evidence record

Each item or excerpt should carry the following fields where available. Missing information is stored as `unknown`, not inferred.

| Field | Description |
|---|---|
| `evidence_id` | Stable internal identifier for citation in the analysis |
| `source_type` / `platform` | Source class and named platform or publication |
| `source_locator` | Public URL or permitted reference needed to revisit the source |
| `published_at` / `collected_at` | Original date when available and collection date |
| `access_method` | Manual, official export/API, or other permitted method |
| `content_excerpt` | Minimum relevant excerpt needed for analysis, preserving meaning and context |
| `service_category` | Explicit category only; otherwise unknown |
| `city` / `household_context` / `discovery_channel` | Explicitly stated context only; otherwise unknown |
| `booking_or_repeat_status` | Directly stated status, `not stated`, or `unknown`; never inferred from sentiment |
| `journey_moment` | Need trigger, discovery, booking, service completion, follow-up, later need, repeat decision, or other / unknown |
| `codes` | Researcher-reviewed labels from the evolving codebook |
| `sentiment` | Optional descriptive code; never used as a substitute for need or behavior |
| `review_status` | AI draft, researcher reviewed, corrected, excluded, or pending |
| `exclusion_or_correction_reason` | Reason an item or AI-generated label was changed or excluded |

### 7.4 Opportunity comparison framework

For each candidate opportunity area, the engine prepares a structured comparison, not an automatic ranking presented as fact:

| Dimension | What the researcher records |
|---|---|
| Customer need or tension | The need in plain language, grounded in evidence |
| Journey context | When the need appears and what happened before/after |
| Existing workaround | What the person says they did outside or inside the app |
| Evidence footprint | Item count, distinct source types, date range, and supporting evidence IDs |
| Segment/context clues | Category, city, household, discovery channel, only where stated |
| Return relationship | Whether repeat booking is directly described, absent, or unknown |
| Counterevidence | Evidence that complicates or contradicts the proposed pattern |
| Bias and confidence note | How source selection, missing context, or low evidence volume limits the claim |
| Research implication | What should be checked in metric analysis or primary research next |

The researcher may prioritize candidates using an explicit rubric such as evidence recurrence, potential connection to customer behavior, user importance, and researchability. Any weights are provisional; show the rubric and inputs. Do not treat mention volume as market size or as proof that an intervention will change 90-day repeat booking.

---

## 8. Features and Requirements

Priority: **P0** = required for a credible Part 1 workflow; **P1** = useful if time and permitted source access allow; **P2** = future extension. These priorities are product recommendations for the assignment.

### 8.1 Source register and collection (P0)

| ID | Requirement |
|---|---|
| S1 | Researcher can create a source record with platform, source class, query or selection rationale, date range, access method, and permission/terms check status. |
| S2 | Workflow supports manual evidence entry/import and any additional collection method only when permitted by the source. |
| S3 | Workflow records items found, items screened, items included, and items excluded per source, with a reason where practical. |
| S4 | Workflow blocks or explicitly flags logged-in Urban Company pages and app data as out of scope. |
| S5 | Source coverage view reports volume by source class and date range; it distinguishes customer conversations from company disclosures. |

### 8.2 Cleaning and evidence preparation (P0)

| ID | Requirement |
|---|---|
| E1 | Assign a stable `evidence_id` to every analyzed item or excerpt. |
| E2 | Detect exact and likely duplicate or cross-posted content; retain provenance and let the researcher decide whether to merge or exclude. |
| E3 | Preserve enough surrounding context to avoid reversing the meaning of a comment, including reply context when relevant and permitted. |
| E4 | Normalize formatting without silently changing wording; clearly distinguish verbatim text from paraphrase or translation. |
| E5 | Minimize personal data in stored excerpts and outputs. Do not expose handles or identifiable details unless needed to revisit the public source; prefer source links and evidence IDs. |
| E6 | Mark fields as unknown when not stated. The system must not infer city, family type, acquisition source, customer identity, service completion, or repeat status from indirect clues. |

### 8.3 Coding and theme identification (P0)

| ID | Requirement |
|---|---|
| A1 | Use an editable codebook that covers journey moment, need/expectation, decision trigger, alternative/workaround, stated return reason/barrier, outcome, and evidence polarity/counterexample. |
| A2 | AI may propose labels and concise summaries, but every proposal links to the evidence IDs and remains marked as unreviewed until a researcher reviews it. |
| A3 | Keep sentiment separate from behavioral explanation. A positive or negative label alone cannot become an opportunity finding. |
| A4 | Support multiple codes per item and allow a researcher to correct, reject, or add a code. |
| A5 | Preserve original AI output, corrected output, reviewer rationale, and review date for the required correction examples. |
| A6 | Identify emerging themes and show representative evidence plus counterevidence; avoid presenting a theme without inspectable examples. |
| A7 | Compare by category, city, household type, or discovery channel only when the evidence includes that attribute and the sample is large enough to describe cautiously. |

### 8.4 Synthesis and opportunity comparison (P0)

| ID | Requirement |
|---|---|
| O1 | Generate a draft synthesis that separates observed statements, researcher interpretation, and open questions. |
| O2 | Each substantive claim in the synthesis has one or more evidence IDs and source links/locators. |
| O3 | Show item counts and source mix beside theme summaries; counts are labeled as analyzed public items, not customers or prevalence. |
| O4 | Flag when a proposed theme rests on one source type, a narrow time window, repeated/duplicated items, or very few examples. |
| O5 | Show unknown repeat status as unknown; do not classify a silent author as a non-returner. |
| O6 | Include counterexamples, disconfirming evidence, and alternative explanations in the opportunity comparison. |
| O7 | Export a concise, editable opportunity summary suitable for the discovery findings and the one-slide engine explanation in the final deck. |

### 8.5 Bias and coverage controls (P0)

| ID | Requirement |
|---|---|
| B1 | Display a clear notice that public posts are self-selected and may overrepresent strong positive or negative experiences. |
| B2 | State that customers who do not post are invisible; the workflow cannot directly observe silent non-returners. |
| B3 | Track source and sampling method so source-specific bias can be discussed rather than averaged away. |
| B4 | Separate “not mentioned” from “did not happen” and “did not return.” |
| B5 | Produce a gap list of missing contexts and questions to validate with primary research, including how to recruit both returners and non-returners. |
| B6 | Avoid claims of representativeness, causal impact, or customer-level rates from public conversation counts. |

### 8.6 Evidence log and evaluation (P0)

| ID | Requirement |
|---|---|
| Q1 | Export sources and volume analyzed, with the source class, method, date range, and included/excluded counts. |
| Q2 | Support a researcher-created golden set of about 20 items with human labels, engine labels, agreement results, and disagreements. |
| Q3 | Report agreement by label dimension as raw counts and percentages with denominators; include the small sample size and avoid overstating reliability. |
| Q4 | Capture at least 2–3 examples where the researcher rejected or corrected AI output, including the original output, correction, evidence, and reason. |
| Q5 | Provide a compact quality review checklist: provenance, context, code accuracy, unsupported claims, duplicate handling, unknown fields, and bias notes. |
| Q6 | Make the AI Evidence Log viewable to anyone with the submitted link, as required by the project brief; do not include personal or restricted content. |

### 8.7 User interface and accessibility (P0)

| ID | Requirement |
|---|---|
| U1 | Provide a simple researcher workflow: register sources → import/record items → review evidence → code → compare themes → export evidence log and synthesis. |
| U2 | Provide search and filters for source, date, category, journey moment, code, review status, and known/unknown context. |
| U3 | Show source context and linked evidence next to AI-generated themes; never make the user open a separate untraceable summary to verify a claim. |
| U4 | Clearly distinguish AI-generated drafts from researcher-approved content. |
| U5 | Support keyboard use, readable contrast, and a mobile-usable view for review if the chosen tool allows it. |

### 8.8 Future (P1/P2)

- **P1:** Additional permitted source adapters, multilingual coding with original-text retention, richer date and category comparisons, versioned codebooks.
- **P2:** Longitudinal refreshes, alerts for emerging themes, collaboration and reviewer comments, broader source coverage.
- No future item should weaken source permissions, traceability, or the unknown-label rules.

---

## 9. Solution Architecture (Implementation-Agnostic)

The brief allows Claude, GPTs, agents, workflows, n8n, Zapier, Perplexity, or another AI-native stack. It specifies the outcomes and evidence of quality, not a required architecture. A practical implementation can use a spreadsheet/database plus AI-assisted analysis; a RAG layer is optional if it helps retrieve evidence reliably. A chat interface is not required.

### 9.1 Logical workflow

1. **Source planning:** define source classes, search queries, date ranges, access methods, and inclusion rules.
2. **Permitted collection:** gather public material through allowed access paths or manually import it; log source coverage and exclusions.
3. **Preparation:** assign evidence IDs, retain provenance and context, identify duplicates, and minimize personal details.
4. **AI-assisted coding:** propose structured labels and short evidence-grounded summaries; return the relevant excerpts and IDs with each proposal.
5. **Researcher review:** approve, edit, reject, or mark unknown; preserve correction history.
6. **Comparison:** group evidence into themes and compare candidate opportunities with source mix, evidence footprint, counterexamples, and limitations.
7. **Validation and export:** score the approximately 20-item hand-labeled set, document 2–3 corrections, and export a shareable evidence log and findings summary.

### 9.2 Minimum logical components

| Component | Responsibility |
|---|---|
| Source register | Permissions/access notes, platform, query/sample method, date range, volume |
| Evidence store | Evidence IDs, excerpts, source locators, metadata, review status |
| Codebook | Versioned definitions and examples for each label |
| AI analysis step | Candidate labels, summaries, theme proposals, and evidence references |
| Review interface | Human approval, correction, exclusion, and rationale capture |
| Synthesis/export | Theme comparisons, uncertainty and bias notes, evidence log outputs |

### 9.3 Output contract

Every output claiming a pattern must include: (1) what was observed, (2) the number and types of public items supporting it, (3) evidence IDs/links, (4) what is unknown or contradictory, and (5) a limitation note. The system must not produce customer-level repeat rates from public posts.

---

## 10. Edge Cases and Handling

| Situation | Required behavior |
|---|---|
| A public post does not say whether the author booked Urban Company | Keep brand/customer relationship unknown; do not count as a UC customer |
| A post describes one bad service but no later behavior | Code the service experience if relevant; set return behavior to unknown |
| A customer says they never booked again | Record as a self-reported non-return, with the time period and context if stated; do not generalize to all non-returners |
| A customer says they booked again | Record as self-reported repeat behavior; do not assume it occurred within the assignment's 90-day window unless timing is explicit |
| The source has a star rating but no explanatory text | Retain as rating-only evidence; do not infer the underlying need or reason |
| Several users repeat the same viral post or text | Flag likely duplication; count and describe transparently |
| Sarcasm, ambiguous wording, or unclear context | Mark uncertain and require researcher review; do not force a confident code |
| City, household type, category, or discovery channel is absent | Mark unknown; do not infer from username, profile image, language, or stereotypes |
| Public content includes personal or sensitive details | Minimize or redact in stored/exported excerpts; retain only what is necessary and permitted |
| AI produces an unsupported causal claim | Reject or rewrite it, retain the correction example, and remove it from the findings |
| Platform access rules prohibit collection or reuse | Do not collect; record the source as excluded and explain the access limitation |
| Company earnings material is included | Label it as company/business context, never as a customer's account |

---

## 11. Implementation Phases and Risks

### Phase 0: Research setup

- Confirm the fellow's research questions and intended project timeline.
- Select a feasible source mix and date window; review access permissions and platform terms.
- Draft inclusion/exclusion rules, evidence schema, and initial codebook.
- Establish how the evidence log will be shared without exposing restricted material.

### Phase 1: Working discovery workflow

- Build the source register and evidence intake path.
- Enable deduplication, metadata capture, AI-assisted coding, and human review.
- Generate a first theme view with source mix and evidence links.

### Phase 2: Quality and bias review

- Hand-label about 20 items and compare engine labels with researcher labels.
- Record disagreements and 2–3 AI correction/rejection examples.
- Audit source provenance, unsupported claims, unknown fields, duplicates, and bias statements.
- Revise the codebook and synthesis before presenting findings.

### Phase 3: Shareable Part 1 deliverables

- Publish the testable discovery engine/workflow link.
- Publish the AI Evidence Log with view access for anyone with the link.
- Prepare the one-slide explanation of how the workflow gathers, analyzes, and validates evidence.
- Hand off opportunity hypotheses and evidence gaps to Parts 2 and 3; do not present them as validated solutions.

### Risks and mitigations

| Risk | Why it matters | Mitigation |
|---|---|---|
| Negative-post bias dominates | A complaint-heavy sample can make service failures look like the only driver | Show source mix and sampling method; seek varied source classes and positive/neutral material where available; state the limitation |
| Non-returners leave no public trace | The silent population cannot be identified from public posts | Mark repeat status unknown unless stated; use the engine to generate interview hypotheses, then recruit non-returners for Part 3 |
| AI invents causal explanations | A fluent summary can exceed what an excerpt supports | Require evidence IDs, direct/interpretive separation, human approval, golden-set checks, correction log |
| Source access is limited or inconsistent | Coverage may skew by platform, city, language, or category | Log access path and exclusions; adapt the sample; report coverage gaps rather than filling them with guesses |
| Duplicate or viral content inflates theme volume | Reposts can make one experience appear widespread | Detect/flag duplicates and report unique-item handling rules |
| Sensitive details appear in public posts | Reproducing unnecessary personal information creates avoidable privacy risk | Minimize, redact, restrict access where needed, and avoid collecting identifiers not needed for the analysis |
| The sample is too small for segmentation | Small cells create misleading comparisons | Suppress or caveat thin comparisons; keep attributes unknown when absent; avoid generalizing from a few items |
| Researcher confirmation bias | Analysts may favor a preferred solution or first narrative | Preserve counterevidence, record codebook changes, compare multiple candidate areas, and document corrections |
| Company statements are confused with customer voice | Business disclosures do not reveal individual customer motives | Label company material separately and use it only for context |

---

## 12. Workflow Adoption and Handoff

This is a project research tool, not a public consumer product. The initial audience is the fellow and project reviewers.

### 12.1 Positioning

“A transparent AI-assisted research workflow that helps the team find and compare customer-reported home-service needs from permitted public evidence, while keeping source bias and uncertainty visible.”

### 12.2 First-use path

1. Open the workflow and review its source-access and evidence-handling rules.
2. Inspect the source register and the sources/date range already analyzed.
3. Open a theme or opportunity and follow its evidence IDs to the original public context.
4. Review or correct labels; inspect counterexamples and unknown fields.
5. Open the evidence log to see the hand-labeled set, agreement, and corrected AI outputs.

### 12.3 Handoff outputs

- Testable link to the AI discovery engine.
- One-slide workflow explanation for the final deck.
- AI Evidence Log with view access for anyone with the link.
- Opportunity hypotheses and research questions that can inform the metric breakdown and interviews.

---

## 13. Known Limitations

- Public conversations are not a representative sample of Urban Company customers.
- People who never post publicly—including many customers who may not return—cannot be directly observed through this workflow.
- Self-reported behavior may not include dates needed to classify a booking within 90 days.
- Platform search and public-access methods can vary in completeness and change over time.
- Language, city, category, and household context may be missing or unevenly represented.
- AI coding can miss sarcasm, context, and mixed experiences; human review reduces but does not eliminate error.
- A recurring theme in public posts is a hypothesis for later research, not proof that fixing it will raise repeat booking.
- The tool does not calculate the official business metric or establish causal impact.

---

## 14. Open Questions

1. Which source classes and platforms are both useful and permitted for this project, and what access methods will be used?
2. What date range and service-category scope are feasible given the project's timeline and source availability?
3. Which languages will the researcher include, and who will validate translations or multilingual labels?
4. What minimum context must be stored to preserve meaning while minimizing personal data?
5. Which codebook dimensions should be mandatory, and which should remain exploratory?
6. Which tool will host the workflow and evidence log, and can reviewers access both without sign-in or special permission?
7. How should a candidate opportunity be prioritized for primary research without confusing post volume with prevalence or impact?

---

## 15. Deliverables Mapping (Part 1 of the Project Brief)

| Part 1 requirement | Where addressed in this PRD | Evidence at completion |
|---|---|---|
| Analyze permitted public feedback at scale | §§7–9 | Source register, source mix and volume, repeatable analysis flow |
| Cover the named and other relevant public source types | §7.1 | Source inventory with access method and exclusions |
| Answer the discovery questions about expectations, needs, alternatives, return reasons, and unmet needs | §7.2 | Coded evidence and traceable theme comparisons |
| Compare patterns by category, city, household, and discovery source where possible | §§7.3–7.4, 8.3 | Comparison fields with unknowns and sample caveats |
| Account for negative-post bias and missing non-returners | §§3.4, 6.1, 8.5, 10, 13 | Sampling limitations, unknown behavior labels, evidence-gap list |
| Go beyond summaries and sentiment analysis | §§7.4, 8.3–8.5 | Opportunity framework with workarounds, counterevidence, and research implications |
| Demonstrate collection, analysis, themes, insight generation, and quality validation | §§8–9, 11 | Testable workflow plus review trail |
| AI Evidence Log: sources and volume | §§6.1, 8.6 | Shareable source/method/count log |
| AI Evidence Log: approximately 20 hand-labeled items and agreement | §8.6 | Golden-set labels, counts, denominators, disagreements |
| AI Evidence Log: 2–3 rejected/corrected AI outputs | §§8.3, 8.6 | Original output, correction, evidence, and reason |
| One-slide explanation in the final deck | §§8.4, 9, 12 | Concise workflow description and evidence trail |

**Scope boundary:** Parts 2–8 of the brief are not specified by this PRD. The discovery engine's output is evidence and opportunity hypotheses for later work; it is not the final problem definition, interview study, customer-facing MVP, MVP user test, success plan, or final deck.

---

## Appendix A: Example Evidence-to-Insight Record

**Example only; not a finding or a real customer quote.**

| Field | Example value |
|---|---|
| Evidence ID | `EV-0001` |
| Source | Public discussion thread; exact platform and URL recorded in source register |
| Excerpt | “I needed someone the same evening, so I called the local person my neighbor uses.” |
| Directly stated | Same-evening need; neighbor referral; local provider used |
| Researcher code | Reactive need; non-app alternative; neighbor referral |
| Repeat status | Unknown |
| AI proposal | “The customer prefers local providers over Urban Company.” |
| Researcher correction | “This excerpt only says a local provider was used for an urgent need. It does not establish prior UC use or a general preference.” |
| Why corrected | The AI inferred brand history and stable preference that the excerpt does not state |
| Limitation | One public item; no evidence of booking completion or 90-day behavior |

---

## Appendix B: Source and Sampling Log Template

| Source / platform | Source class | Query or selection rule | Date window | Access method / permission check | Found | Screened | Included | Excluded and reason |
|---|---|---|---|---|---:|---:|---:|---|
| To be completed | To be completed | To be completed | To be completed | To be completed | — | — | — | — |

