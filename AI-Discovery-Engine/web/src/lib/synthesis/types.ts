export type Theme = {
  theme_id: string;
  title: string;
  summary: string;
  primary_codes: string[];
  journey_moments: string[];
  evidence_ids: string[];
  counterevidence_ids: string[];
  counterevidence_note: string;
  source_classes: string[];
  public_item_count: number;
  bias_banner: string;
};

export type OpportunityCard = {
  opportunity_id: string;
  title: string;
  customer_need_or_tension: string;
  journey_context: string;
  workaround: string;
  evidence_footprint: {
    public_item_count: number;
    source_classes: string[];
    date_range: { min: string | null; max: string | null };
    evidence_ids: string[];
  };
  segment_clues: {
    categories: string[];
    cities: string[];
    households: string[];
    caveat: string;
  };
  return_relationship: {
    stated_repeat_ids: string[];
    stated_non_return_ids: string[];
    unknown_or_not_stated_count: number;
    note: string;
  };
  counterevidence: {
    evidence_ids: string[];
    note: string;
  };
  bias_and_confidence: string[];
  research_implication: string;
  linked_theme_ids: string[];
  rubric_scores: {
    evidence_recurrence: number;
    metric_link_plausibility: number;
    user_importance: number;
    researchability: number;
    total: number;
  };
  priority_rank: number;
};

export type PrioritizationRubric = {
  name: string;
  note: string;
  weights: {
    evidence_recurrence: number;
    metric_link_plausibility: number;
    user_importance: number;
    researchability: number;
  };
  scale: string;
};

export type OpportunityBrief = {
  generated_at: string;
  wave: string;
  codebook_version: string;
  synthesis_version: string;
  headline: string;
  slide_ready_bullets: string[];
  shortlist: Array<{
    opportunity_id: string;
    title: string;
    why_it_matters: string;
    public_item_count: number;
    research_implication: string;
  }>;
  interview_gap_questions: string[];
  metric_handoff_notes: string[];
  limitations: string[];
};

export type SynthesisSnapshot = {
  generated_at: string;
  wave: string;
  synthesis_version: string;
  codebook_version: string;
  reviewed_item_count: number;
  excluded_ai_drafts: number;
  rubric: PrioritizationRubric;
  themes: Theme[];
  opportunities: OpportunityCard[];
  brief: OpportunityBrief;
  global_bias_banners: string[];
};
