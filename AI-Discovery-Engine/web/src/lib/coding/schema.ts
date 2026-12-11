import type {
  BookingOrRepeatStatus,
  JourneyMoment,
  Sentiment,
} from "@/lib/types";

export const CODING_PROMPT_VERSION = "coding-prompt-v1";
export const CODING_SCHEMA_VERSION = "coding-output-v1";

export type CodingDraft = {
  evidence_id: string;
  observed_statement: string;
  interpretation: string;
  journey_moment: JourneyMoment;
  codes: string[];
  sentiment: Sentiment | null;
  booking_or_repeat_status: BookingOrRepeatStatus;
  service_category: string;
  city: string;
  household_context: string;
  discovery_channel: string;
  confidence_notes: string;
  refused_inferences: string[];
};

export type StoredAiOutput = {
  schema_version: string;
  prompt_version: string;
  codebook_version: string;
  provider: "groq" | "openai" | "anthropic" | "heuristic";
  model: string;
  coded_at: string;
  draft: CodingDraft;
  raw_text?: string;
  guard_notes: string[];
};

export const CODING_JSON_SCHEMA_HINT = `{
  "evidence_id": "EV-0001",
  "observed_statement": "What the excerpt explicitly says (paraphrase tightly; no new facts)",
  "interpretation": "Cautious researcher interpretation, clearly marked as interpretation",
  "journey_moment": "need_trigger|discovery|booking|service_completion|follow_up|later_need|repeat_decision|other|unknown",
  "codes": ["codebook codes only; multiple allowed"],
  "sentiment": "positive|negative|mixed|neutral|unknown|null",
  "booking_or_repeat_status": "stated_repeat|stated_non_return|not_stated|unknown|insufficient_timing",
  "service_category": "explicit category or unknown",
  "city": "explicit city or unknown",
  "household_context": "explicit household context or unknown",
  "discovery_channel": "explicit discovery channel or unknown",
  "confidence_notes": "short note on uncertainty",
  "refused_inferences": ["list of inferences you deliberately did not make"]
}`;

export function parseCodingDraft(raw: unknown): CodingDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.evidence_id !== "string") return null;
  return {
    evidence_id: obj.evidence_id,
    observed_statement: String(obj.observed_statement ?? ""),
    interpretation: String(obj.interpretation ?? ""),
    journey_moment: (obj.journey_moment as JourneyMoment) || "unknown",
    codes: Array.isArray(obj.codes) ? obj.codes.map(String) : [],
    sentiment: (obj.sentiment as Sentiment | null) ?? null,
    booking_or_repeat_status:
      (obj.booking_or_repeat_status as BookingOrRepeatStatus) || "unknown",
    service_category: String(obj.service_category ?? "unknown"),
    city: String(obj.city ?? "unknown"),
    household_context: String(obj.household_context ?? "unknown"),
    discovery_channel: String(obj.discovery_channel ?? "unknown"),
    confidence_notes: String(obj.confidence_notes ?? ""),
    refused_inferences: Array.isArray(obj.refused_inferences)
      ? obj.refused_inferences.map(String)
      : [],
  };
}
