/**
 * Phase 0 schema stubs — mirror ../../schemas/*.schema.json
 * Unknown attributes must remain the string "unknown", never inferred.
 */

export type SourceClass =
  | "app_review"
  | "complaint_review"
  | "reddit"
  | "social"
  | "youtube"
  | "company_disclosure"
  | "other";

export type AccessMethod =
  | "manual"
  | "official_api"
  | "permitted_export"
  | "other_permitted";

export type PermissionCheck = "pass" | "exclude" | "conditional";

export type ReviewStatus =
  | "pending"
  | "ai_draft"
  | "reviewed"
  | "corrected"
  | "excluded";

export type BookingOrRepeatStatus =
  | "stated_repeat"
  | "stated_non_return"
  | "not_stated"
  | "unknown"
  | "insufficient_timing";

export type JourneyMoment =
  | "need_trigger"
  | "discovery"
  | "booking"
  | "service_completion"
  | "follow_up"
  | "later_need"
  | "repeat_decision"
  | "other"
  | "unknown";

export type Sentiment =
  | "positive"
  | "negative"
  | "mixed"
  | "neutral"
  | "unknown";

export type DuplicateDisposition = "include" | "exclude" | "merge";

export interface SourceRegisterEntry {
  source_id: string;
  source_class: SourceClass;
  platform: string;
  query_or_selection_rule: string;
  date_window: string;
  access_method: AccessMethod;
  permission_check: PermissionCheck;
  permission_notes?: string;
  found: number;
  screened: number;
  included: number;
  excluded: number;
  exclusion_reasons: string[];
}

export interface EvidenceItem {
  evidence_id: string;
  source_id: string;
  source_locator: string;
  published_at: string | null;
  collected_at: string;
  access_method: AccessMethod;
  content_excerpt: string;
  excerpt_is_translation_or_paraphrase: boolean;
  service_category: string;
  city: string;
  household_context: string;
  discovery_channel: string;
  booking_or_repeat_status: BookingOrRepeatStatus;
  journey_moment: JourneyMoment;
  codes: string[];
  sentiment: Sentiment | null;
  review_status: ReviewStatus;
  duplicate_of: string | null;
  duplicate_disposition: DuplicateDisposition | null;
  ai_output: string | null;
  corrected_output: string | null;
  correction_reason: string | null;
  exclusion_or_correction_reason: string | null;
  codebook_version: string;
}

export interface CodebookCode {
  code: string;
  definition: string;
  positive_example: string;
  negative_example: string;
  do_not_infer: string;
}

export interface CodebookDimension {
  id: string;
  label: string;
  codes: CodebookCode[];
}

export interface Codebook {
  version: string;
  updated_at: string;
  notes: string;
  dimensions: CodebookDimension[];
}

/** Hard out-of-scope markers for intake (Phase 1 will enforce). */
export const OUT_OF_SCOPE_SOURCE_FLAGS = [
  "logged_in_urban_company_page",
  "urban_company_app",
  "private_chat",
] as const;
