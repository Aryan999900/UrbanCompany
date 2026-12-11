export type LabelBundle = {
  codes: string[];
  journey_moment: string;
  booking_or_repeat_status: string;
  sentiment: string | null;
  service_category: string;
};

export type GoldenSetItem = {
  evidence_id: string;
  source_class: string;
  theme_tags: string[];
  engine: LabelBundle;
  human: LabelBundle;
  notes: string;
};

export type GoldenSet = {
  version: string;
  wave: string;
  locked_at: string;
  n: number;
  selection_rule: string;
  labeling_protocol: string;
  sample_size_caveat: string;
  items: GoldenSetItem[];
};

export type DimensionAgreement = {
  dimension: string;
  agree: number;
  total: number;
  rate: number;
  disagree_ids: string[];
};

export type DisagreementRecord = {
  evidence_id: string;
  source_class: string;
  dimensions: string[];
  engine: LabelBundle;
  human: LabelBundle;
  root_cause: string;
  notes: string;
};

export type AgreementReport = {
  version: string;
  wave: string;
  generated_at: string;
  n: number;
  sample_size_caveat: string;
  overall_exact: { agree: number; total: number; rate: number };
  by_dimension: DimensionAgreement[];
  disagreements: DisagreementRecord[];
  stratification: Record<string, number>;
};

export type CorrectionExample = {
  example_id: string;
  evidence_id: string;
  source_class: string;
  original_ai_codes: string[];
  corrected_codes: string[];
  original_excerpt_summary: string;
  reason: string;
  root_cause: string;
  linked_correction_id?: string;
};

export type CorrectionExamplesPack = {
  version: string;
  wave: string;
  finalized_at: string;
  note: string;
  examples: CorrectionExample[];
};

export type ChecklistItem = {
  id: string;
  label: string;
  status: "pass" | "fail" | "na";
  notes: string;
};

export type QualityChecklist = {
  version: string;
  wave: string;
  signed_off_at: string;
  signed_off_by: string;
  items: ChecklistItem[];
  open_risks: string[];
};

export type EvidenceLogSnapshot = {
  generated_at: string;
  wave: string;
  sources_and_volume: {
    evidence_n: number;
    by_source_class: Record<string, number>;
    customer_voice_n: number;
    company_disclosure_n: number;
    reviewed_or_corrected: number;
    ai_draft_remaining: number;
  };
  golden_set: GoldenSet;
  agreement: AgreementReport;
  correction_examples: CorrectionExamplesPack;
  quality_checklist: QualityChecklist;
};
