import type {
  BookingOrRepeatStatus,
  DuplicateDisposition,
  EvidenceItem,
  JourneyMoment,
  ReviewStatus,
  Sentiment,
} from "@/lib/types";

export type ReviewAction = "approve" | "correct" | "exclude";

export type ReviewRequest = {
  evidence_id: string;
  action: ReviewAction;
  codes?: string[];
  journey_moment?: JourneyMoment;
  booking_or_repeat_status?: BookingOrRepeatStatus;
  service_category?: string;
  city?: string;
  household_context?: string;
  discovery_channel?: string;
  sentiment?: Sentiment | null;
  duplicate_disposition?: DuplicateDisposition | null;
  correction_reason?: string;
  exclusion_or_correction_reason?: string;
  reviewer_notes?: string;
};

export type CorrectionRecord = {
  correction_id: string;
  evidence_id: string;
  corrected_at: string;
  action: ReviewAction;
  original_ai_output: string | null;
  original_codes: string[];
  corrected_codes: string[];
  original_journey_moment: JourneyMoment;
  corrected_journey_moment: JourneyMoment;
  original_repeat_status: BookingOrRepeatStatus;
  corrected_repeat_status: BookingOrRepeatStatus;
  reason: string;
  reviewer_notes?: string;
};

export type ReviewSummary = {
  total: number;
  by_status: Record<ReviewStatus, number>;
  corrections: number;
  duplicates_with_disposition: number;
  unknowns_audit: {
    sample_size: number;
    city_unknown: number;
    household_unknown: number;
    discovery_unknown: number;
    repeat_unknown_or_not_stated: number;
  };
  ready_for_synthesis: boolean;
  blocking_ai_drafts: number;
};

export type ReviewableFields = Pick<
  EvidenceItem,
  | "codes"
  | "journey_moment"
  | "booking_or_repeat_status"
  | "service_category"
  | "city"
  | "household_context"
  | "discovery_channel"
  | "sentiment"
  | "duplicate_disposition"
>;
