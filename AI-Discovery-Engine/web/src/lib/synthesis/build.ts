import type { EvidenceItem, SourceRegisterEntry } from "@/lib/types";
import type {
  OpportunityBrief,
  OpportunityCard,
  PrioritizationRubric,
  SynthesisSnapshot,
  Theme,
} from "@/lib/synthesis/types";

export const SYNTHESIS_VERSION = "synthesis-v1";

const RUBRIC: PrioritizationRubric = {
  name: "Provisional Wave 1 opportunity rubric",
  note: "Scores are researcher judgment aids. Public-item volume is NOT market size or prevalence.",
  weights: {
    evidence_recurrence: 0.25,
    metric_link_plausibility: 0.3,
    user_importance: 0.25,
    researchability: 0.2,
  },
  scale: "1–5 per dimension; total = weighted sum (max 5)",
};

const GLOBAL_BIAS = [
  "Public posts are self-selected and often over-represent strong negative (or promotional) experiences.",
  "Customers who never return and never post are invisible here — repeat status stays unknown unless stated.",
  "Counts are analyzed public items, not Urban Company customers or 90-day repeat rates.",
  "Company disclosures are business context only and are excluded from customer-opportunity footprints.",
];

type ThemeSeed = {
  theme_id: string;
  title: string;
  summary: string;
  primary_codes: string[];
  journey_moments: string[];
  counter_codes?: string[];
  counter_note: string;
};

type OppSeed = {
  opportunity_id: string;
  title: string;
  customer_need_or_tension: string;
  journey_context: string;
  workaround: string;
  include_codes: string[];
  include_journeys?: string[];
  exclude_source_classes?: string[];
  counter_codes?: string[];
  counter_note: string;
  research_implication: string;
  linked_theme_ids: string[];
  rubric: Omit<OpportunityCard["rubric_scores"], "total">;
};

const THEME_SEEDS: ThemeSeed[] = [
  {
    theme_id: "TH-01",
    title: "Rebooking & schedule friction after a completed job",
    summary:
      "People describe reschedules, no-shows, long-term plan lock-in, and hard recovery paths that make the next booking feel costly.",
    primary_codes: ["barrier_friction_rebook"],
    journey_moments: ["booking", "follow_up", "repeat_decision"],
    counter_codes: ["driver_saved_pro_or_habit", "outcome_satisfied"],
    counter_note:
      "Several returners still describe UC as convenient/hassle-free — friction is not universal.",
  },
  {
    theme_id: "TH-02",
    title: "Trust break → leave for a local / regular technician",
    summary:
      "After damage, unresolved repair, or feeling scammed, people say they will not return and prefer a local accountable pro.",
    primary_codes: ["barrier_trust_broken", "alt_local_pro"],
    journey_moments: ["follow_up", "repeat_decision", "service_completion"],
    counter_codes: ["outcome_satisfied", "driver_saved_pro_or_habit"],
    counter_note:
      "Many accounts still report skilled/professional pros and multi-year use.",
  },
  {
    theme_id: "TH-03",
    title: "Habit & saved-pro loops that pull people back",
    summary:
      "Returners describe UC as a default for multiple categories, or repeatedly booking the same trusted professional.",
    primary_codes: ["driver_saved_pro_or_habit", "outcome_satisfied"],
    journey_moments: ["repeat_decision", "service_completion"],
    counter_codes: ["barrier_trust_broken", "barrier_friction_rebook"],
    counter_note:
      "Habit can break after a single bad follow-up or plan friction episode.",
  },
  {
    theme_id: "TH-04",
    title: "Price / renewal opacity after first use",
    summary:
      "Some customers who already used UC describe sharp renewal or add-on price jumps that change willingness to continue.",
    primary_codes: ["expect_fair_price_transparency"],
    journey_moments: ["repeat_decision", "booking"],
    counter_note: "Thin theme — only a few explicit public items in Wave 1.",
  },
  {
    theme_id: "TH-05",
    title: "Unresolved post-job support loops",
    summary:
      "After something goes wrong, people describe chatbot walls, closed tickets, or refunds that never land — then decide not to return.",
    primary_codes: ["outcome_unresolved", "barrier_trust_broken"],
    journey_moments: ["follow_up", "repeat_decision"],
    counter_codes: ["outcome_satisfied"],
    counter_note:
      "Positive service-completion stories exist; unresolved support is concentrated in complaint-heavy sources.",
  },
];

const OPP_SEEDS: OppSeed[] = [
  {
    opportunity_id: "OPP-01",
    title: "Make the next need feel continuous after a completed booking",
    customer_need_or_tension:
      "After a job (or failed plan), people need a clear, low-friction path for the next related need — without opaque reschedules or feeling trapped in a package.",
    journey_context:
      "Shows up at booking recovery, follow-up, and the later repeat decision.",
    workaround:
      "Cancel and wait for refunds; switch to another app; stop chasing the platform; call a local person.",
    include_codes: ["barrier_friction_rebook"],
    linked_theme_ids: ["TH-01"],
    counter_codes: ["driver_saved_pro_or_habit"],
    counter_note:
      "Habitual returners still find UC convenient — opportunity is strongest where recovery failed.",
    research_implication:
      "Interview returners vs non-returners about what happened in the 1–2 weeks after completion and at the next household need. Map product surfaces that could reconnect without coupons.",
    rubric: {
      evidence_recurrence: 4,
      metric_link_plausibility: 5,
      user_importance: 4,
      researchability: 5,
    },
  },
  {
    opportunity_id: "OPP-02",
    title: "Restore accountability after a broken job so local exit is not the default",
    customer_need_or_tension:
      "When quality/trust breaks, people want a responsible fix. If support fails, they exit to a neighbour/local technician who ‘holds accountability’.",
    journey_context: "Follow-up after damage or failed repair → explicit non-return.",
    workaround:
      "Regular local technician, society electrician/plumber, uninstalling the app.",
    include_codes: ["barrier_trust_broken", "alt_local_pro"],
    linked_theme_ids: ["TH-02", "TH-05"],
    counter_codes: ["outcome_satisfied"],
    counter_note:
      "Many public items still praise professional service — do not treat all UC jobs as trust failures.",
    research_implication:
      "Ask non-returners what ‘accountability’ meant and whether any post-job proof, warranty path, or named owner would have changed the next booking.",
    rubric: {
      evidence_recurrence: 4,
      metric_link_plausibility: 5,
      user_importance: 5,
      researchability: 4,
    },
  },
  {
    opportunity_id: "OPP-03",
    title: "Amplify saved-pro / multi-category habit without inventing need",
    customer_need_or_tension:
      "Returners already use UC as a default or rebook the same pro. The tension is helping the next household need land in-app when habit is fragile.",
    journey_context: "Repeat decision and cross-category use among stated returners.",
    workaround:
      "Some still keep a local option in parallel; habit is not exclusive.",
    include_codes: ["driver_saved_pro_or_habit"],
    exclude_source_classes: ["company_disclosure"],
    linked_theme_ids: ["TH-03"],
    counter_codes: ["barrier_trust_broken", "barrier_friction_rebook"],
    counter_note:
      "Habit collapses after trust or plan friction — designs must not over-nudge.",
    research_implication:
      "With returners, document how they remember the pro/category next time. Test whether post-job artifacts (checklist, pro memory) increase next-need consideration without pushing unneeded services.",
    rubric: {
      evidence_recurrence: 4,
      metric_link_plausibility: 4,
      user_importance: 3,
      researchability: 5,
    },
  },
  {
    opportunity_id: "OPP-04",
    title: "Clarify price continuity between first job and the next booking",
    customer_need_or_tension:
      "Customers who already tried UC can feel betrayed by opaque renewal or add-on jumps when they attempt to continue.",
    journey_context: "Repeat/renew decision after an initial cleaning subscription or booking.",
    workaround: "Refuse renew; compare to local pricing; churn narrative online.",
    include_codes: ["expect_fair_price_transparency"],
    linked_theme_ids: ["TH-04"],
    counter_note:
      "Thin Wave 1 footprint — treat as hypothesis, not a ranked ‘big’ theme by volume.",
    research_implication:
      "In interviews, separate ‘too expensive vs local’ from ‘price changed after I became a customer’. Do not propose discounts as the solution.",
    rubric: {
      evidence_recurrence: 2,
      metric_link_plausibility: 3,
      user_importance: 4,
      researchability: 4,
    },
  },
  {
    opportunity_id: "OPP-05",
    title: "Close the loop after complaints so silence does not equal churn",
    customer_need_or_tension:
      "When something goes wrong, people need a visible resolution path. Unresolved loops coincide with stated non-return.",
    journey_context: "Follow-up / complaint after service completion.",
    workaround: "Public complaint posts; repeated bookings to ‘fix the fix’; exit.",
    include_codes: ["outcome_unresolved"],
    linked_theme_ids: ["TH-05"],
    counter_codes: ["outcome_satisfied"],
    counter_note:
      "Complaint forums over-represent unresolved cases; balance with satisfied completion stories.",
    research_implication:
      "Probe what ‘resolved’ means to customers post-job, and which signals (owner, timeline, proof) would make them willing to book again within 90 days.",
    rubric: {
      evidence_recurrence: 3,
      metric_link_plausibility: 4,
      user_importance: 5,
      researchability: 4,
    },
  },
];

function isCustomerVoice(
  item: EvidenceItem,
  sources: SourceRegisterEntry[],
): boolean {
  const source = sources.find((s) => s.source_id === item.source_id);
  return source?.source_class !== "company_disclosure";
}

function reviewedPool(items: EvidenceItem[]): EvidenceItem[] {
  return items.filter(
    (e) => e.review_status === "reviewed" || e.review_status === "corrected",
  );
}

function footprint(
  items: EvidenceItem[],
  sources: SourceRegisterEntry[],
): OpportunityCard["evidence_footprint"] {
  const dates = items
    .map((e) => e.published_at)
    .filter((d): d is string => Boolean(d))
    .sort();
  const classes = [
    ...new Set(
      items.map((e) => {
        const s = sources.find((x) => x.source_id === e.source_id);
        return s?.source_class ?? "other";
      }),
    ),
  ];
  return {
    public_item_count: items.length,
    source_classes: classes,
    date_range: { min: dates[0] ?? null, max: dates[dates.length - 1] ?? null },
    evidence_ids: items.map((e) => e.evidence_id),
  };
}

function segmentClues(items: EvidenceItem[]): OpportunityCard["segment_clues"] {
  const categories = [
    ...new Set(
      items.map((e) => e.service_category).filter((c) => c && c !== "unknown"),
    ),
  ];
  const cities = [
    ...new Set(items.map((e) => e.city).filter((c) => c && c !== "unknown")),
  ];
  const households = [
    ...new Set(
      items
        .map((e) => e.household_context)
        .filter((c) => c && c !== "unknown"),
    ),
  ];
  const thin =
    cities.length > 0 && cities.length < 3
      ? "City clues are sparse — do not generalize by city."
      : categories.length === 0
        ? "Category often unknown — suppress fine-grained category claims."
        : "Segment labels only where explicitly stated in excerpts.";
  return { categories, cities, households, caveat: thin };
}

function returnRelationship(
  items: EvidenceItem[],
): OpportunityCard["return_relationship"] {
  const stated_repeat_ids = items
    .filter((e) => e.booking_or_repeat_status === "stated_repeat")
    .map((e) => e.evidence_id);
  const stated_non_return_ids = items
    .filter((e) => e.booking_or_repeat_status === "stated_non_return")
    .map((e) => e.evidence_id);
  const unknown_or_not_stated_count = items.filter(
    (e) =>
      e.booking_or_repeat_status === "unknown" ||
      e.booking_or_repeat_status === "not_stated" ||
      e.booking_or_repeat_status === "insufficient_timing",
  ).length;
  return {
    stated_repeat_ids,
    stated_non_return_ids,
    unknown_or_not_stated_count,
    note: "90-day window is usually not stated — treat stated repeat/non-return as self-report only.",
  };
}

function matchByCodes(items: EvidenceItem[], codes: string[]): EvidenceItem[] {
  const set = new Set(codes);
  return items.filter((e) => e.codes.some((c) => set.has(c)));
}

function scoreTotal(
  scores: Omit<OpportunityCard["rubric_scores"], "total">,
): number {
  const w = RUBRIC.weights;
  return Number(
    (
      scores.evidence_recurrence * w.evidence_recurrence +
      scores.metric_link_plausibility * w.metric_link_plausibility +
      scores.user_importance * w.user_importance +
      scores.researchability * w.researchability
    ).toFixed(2),
  );
}

export function buildSynthesis(
  allEvidence: EvidenceItem[],
  sources: SourceRegisterEntry[],
  codebookVersion = "v1",
): SynthesisSnapshot {
  const pool = reviewedPool(allEvidence).filter((e) =>
    isCustomerVoice(e, sources),
  );
  const blocking = allEvidence.filter(
    (e) => e.review_status === "ai_draft" || e.review_status === "pending",
  ).length;

  const themes: Theme[] = THEME_SEEDS.map((seed) => {
    const support = matchByCodes(pool, seed.primary_codes);
    const counter = seed.counter_codes
      ? matchByCodes(pool, seed.counter_codes).filter(
          (e) => !support.some((s) => s.evidence_id === e.evidence_id),
        )
      : [];
    const classes = [
      ...new Set(
        support.map((e) => {
          const s = sources.find((x) => x.source_id === e.source_id);
          return s?.source_class ?? "other";
        }),
      ),
    ];
    return {
      theme_id: seed.theme_id,
      title: seed.title,
      summary: seed.summary,
      primary_codes: seed.primary_codes,
      journey_moments: seed.journey_moments,
      evidence_ids: support.map((e) => e.evidence_id),
      counterevidence_ids: counter.slice(0, 5).map((e) => e.evidence_id),
      counterevidence_note:
        counter.length > 0
          ? seed.counter_note
          : `${seed.counter_note} Counterevidence not found in Wave 1 customer-voice pool.`,
      source_classes: classes,
      public_item_count: support.length,
      bias_banner:
        "Theme counts = public items with matching reviewed codes — not customer prevalence.",
    };
  });

  const opportunities: OpportunityCard[] = OPP_SEEDS.map((seed) => {
    let support = matchByCodes(pool, seed.include_codes);
    if (seed.include_journeys?.length) {
      const j = new Set(seed.include_journeys);
      support = support.filter((e) => j.has(e.journey_moment));
    }
    if (seed.exclude_source_classes?.length) {
      const banned = new Set(seed.exclude_source_classes);
      support = support.filter((e) => {
        const cls =
          sources.find((s) => s.source_id === e.source_id)?.source_class ??
          "other";
        return !banned.has(cls);
      });
    }
    const counter = seed.counter_codes
      ? matchByCodes(pool, seed.counter_codes).filter(
          (e) => !support.some((s) => s.evidence_id === e.evidence_id),
        )
      : [];

    const rubric_scores = {
      ...seed.rubric,
      total: scoreTotal(seed.rubric),
    };

    return {
      opportunity_id: seed.opportunity_id,
      title: seed.title,
      customer_need_or_tension: seed.customer_need_or_tension,
      journey_context: seed.journey_context,
      workaround: seed.workaround,
      evidence_footprint: footprint(support, sources),
      segment_clues: segmentClues(support),
      return_relationship: returnRelationship(support),
      counterevidence: {
        evidence_ids: counter.slice(0, 6).map((e) => e.evidence_id),
        note:
          counter.length > 0
            ? seed.counter_note
            : "No direct counterevidence items matched in Wave 1 — absence is not proof of unanimity.",
      },
      bias_and_confidence: [
        ...GLOBAL_BIAS,
        support.length < 3
          ? "Low public-item footprint — keep as research hypothesis only."
          : "Multiple public items support the tension; still not causal proof for 90-day repeat.",
        seed.counter_note,
      ],
      research_implication: seed.research_implication,
      linked_theme_ids: seed.linked_theme_ids,
      rubric_scores,
      priority_rank: 0,
    };
  })
    .sort((a, b) => b.rubric_scores.total - a.rubric_scores.total)
    .map((opp, idx) => ({ ...opp, priority_rank: idx + 1 }));

  const shortlist = opportunities.slice(0, 5);

  const brief: OpportunityBrief = {
    generated_at: new Date().toISOString(),
    wave: "wave1",
    codebook_version: codebookVersion,
    synthesis_version: SYNTHESIS_VERSION,
    headline:
      "Wave 1 public items surface provisional 90-day repeat hypotheses around post-job continuity, trust recovery, and fragile habit — not coupons. Counts are public items only.",
    slide_ready_bullets: shortlist.map(
      (o) =>
        `${o.opportunity_id}: ${o.title} (${o.evidence_footprint.public_item_count} public items, not customers; rank ${o.priority_rank})`,
    ),
    shortlist: shortlist.map((o) => ({
      opportunity_id: o.opportunity_id,
      title: o.title,
      why_it_matters: o.customer_need_or_tension,
      public_item_count: o.evidence_footprint.public_item_count,
      research_implication: o.research_implication,
    })),
    interview_gap_questions: [
      "What did you expect in the hours/days after the professional left?",
      "When the next home need appeared, what did you do first — and why that channel?",
      "If you did not book UC again, was it active rejection, forgetting, or a better local option?",
      "What would ‘accountability’ after a bad job look like without a discount?",
      "How do you remember a good pro or service category for next time?",
      "Did price feel different on the second booking or renewal versus the first?",
    ],
    metric_handoff_notes: [
      "Decompose 90-day repeat into: next-need recognition → channel choice → successful rebook → completion.",
      "Product can influence customer-side memory, proof, recovery, and cross-category consideration — not professional earnings or coupons.",
      "Public non-return statements ≠ official non-repeat within 90 days.",
    ],
    limitations: [
      ...GLOBAL_BIAS,
      blocking > 0
        ? `Warning: ${blocking} unreviewed AI drafts still in store — excluded from synthesis pool.`
        :       "Synthesis used only reviewed/corrected customer-voice items.",
      "Opportunity ranking is provisional; volume ≠ impact.",
      "No customer-level 90-day repeat rates or prevalence claims are supported by this corpus.",
      "Golden-set agreement (n≈20) is a quality audit sample, not a reliability guarantee.",
    ],
  };

  return {
    generated_at: new Date().toISOString(),
    wave: "wave1",
    synthesis_version: SYNTHESIS_VERSION,
    codebook_version: codebookVersion,
    reviewed_item_count: pool.length,
    excluded_ai_drafts: blocking,
    rubric: RUBRIC,
    themes,
    opportunities,
    brief,
    global_bias_banners: GLOBAL_BIAS,
  };
}
