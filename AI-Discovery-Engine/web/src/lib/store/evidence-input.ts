import type {
  AccessMethod,
  BookingOrRepeatStatus,
  EvidenceItem,
  JourneyMoment,
  ReviewStatus,
  Sentiment,
} from "@/lib/types";
import { nextEvidenceId } from "@/lib/store/ids";
import { findDuplicates } from "@/lib/store/dedup";
import {
  assertPermittedAccessFlag,
  assertPermittedLocator,
} from "@/lib/store/gates";
import { redactPii } from "@/lib/store/pii";
import { todayISODate, unknownIfBlank } from "@/lib/store/normalize";

const ACCESS_METHODS = new Set<AccessMethod>([
  "manual",
  "official_api",
  "permitted_export",
  "other_permitted",
]);

const REPEAT_STATUSES = new Set<BookingOrRepeatStatus>([
  "stated_repeat",
  "stated_non_return",
  "not_stated",
  "unknown",
  "insufficient_timing",
]);

const JOURNEY_MOMENTS = new Set<JourneyMoment>([
  "need_trigger",
  "discovery",
  "booking",
  "service_completion",
  "follow_up",
  "later_need",
  "repeat_decision",
  "other",
  "unknown",
]);

const REVIEW_STATUSES = new Set<ReviewStatus>([
  "pending",
  "ai_draft",
  "reviewed",
  "corrected",
  "excluded",
]);

export type EvidenceInput = {
  source_id?: string;
  source_locator?: string;
  published_at?: string | null;
  collected_at?: string;
  access_method?: string;
  content_excerpt?: string;
  excerpt_is_translation_or_paraphrase?: boolean;
  service_category?: string;
  city?: string;
  household_context?: string;
  discovery_channel?: string;
  booking_or_repeat_status?: string;
  journey_moment?: string;
  codes?: string[] | string;
  sentiment?: string | null;
  review_status?: string;
  access_flag?: string;
  codebook_version?: string;
};

export type PrepareResult =
  | {
      ok: true;
      item: EvidenceItem;
      warnings: string[];
      duplicate_of: string | null;
    }
  | { ok: false; code: string; message: string };

function asAccessMethod(value: string | undefined): AccessMethod {
  if (value && ACCESS_METHODS.has(value as AccessMethod)) {
    return value as AccessMethod;
  }
  return "manual";
}

function asRepeat(value: string | undefined): BookingOrRepeatStatus {
  if (value && REPEAT_STATUSES.has(value as BookingOrRepeatStatus)) {
    return value as BookingOrRepeatStatus;
  }
  return "unknown";
}

function asJourney(value: string | undefined): JourneyMoment {
  if (value && JOURNEY_MOMENTS.has(value as JourneyMoment)) {
    return value as JourneyMoment;
  }
  return "unknown";
}

function asReview(value: string | undefined): ReviewStatus {
  if (value && REVIEW_STATUSES.has(value as ReviewStatus)) {
    return value as ReviewStatus;
  }
  return "pending";
}

function asSentiment(value: string | null | undefined): Sentiment | null {
  if (value === null || value === undefined || value === "") return null;
  const allowed: Sentiment[] = [
    "positive",
    "negative",
    "mixed",
    "neutral",
    "unknown",
  ];
  return allowed.includes(value as Sentiment) ? (value as Sentiment) : null;
}

function asCodes(value: string[] | string | undefined): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  return String(value)
    .split(/[|,]/)
    .map((c) => c.trim())
    .filter(Boolean);
}

export function prepareEvidenceItem(
  input: EvidenceInput,
  existing: EvidenceItem[],
): PrepareResult {
  const sourceId = unknownIfBlank(input.source_id, "");
  if (!sourceId || sourceId === "unknown") {
    return {
      ok: false,
      code: "EX-MISSING-SOURCE",
      message: "source_id is required.",
    };
  }

  const locator = unknownIfBlank(input.source_locator, "");
  const locatorGate = assertPermittedLocator(
    locator === "unknown" ? "" : locator,
  );
  if (!locatorGate.ok) {
    return {
      ok: false,
      code: locatorGate.code,
      message: locatorGate.message,
    };
  }

  const flagGate = assertPermittedAccessFlag(input.access_flag);
  if (!flagGate.ok) {
    return { ok: false, code: flagGate.code, message: flagGate.message };
  }

  const rawExcerpt = unknownIfBlank(input.content_excerpt, "");
  if (!rawExcerpt || rawExcerpt === "unknown") {
    return {
      ok: false,
      code: "EX-MISSING-EXCERPT",
      message: "content_excerpt is required.",
    };
  }

  const pii = redactPii(rawExcerpt);
  const warnings: string[] = [];
  if (pii.redacted) {
    warnings.push(`PII redacted: ${pii.notes.join(", ")}`);
  }

  const duplicates = findDuplicates(pii.text, locator, existing);
  const topDup = duplicates[0] ?? null;
  if (topDup) {
    warnings.push(
      `${topDup.kind} duplicate of ${topDup.evidence_id} (score ${topDup.score.toFixed(2)})`,
    );
  }

  const item: EvidenceItem = {
    evidence_id: nextEvidenceId(existing.map((e) => e.evidence_id)),
    source_id: sourceId,
    source_locator: locator,
    published_at:
      input.published_at === undefined || input.published_at === ""
        ? null
        : input.published_at,
    collected_at: unknownIfBlank(input.collected_at, todayISODate()),
    access_method: asAccessMethod(input.access_method),
    content_excerpt: pii.text,
    excerpt_is_translation_or_paraphrase: Boolean(
      input.excerpt_is_translation_or_paraphrase,
    ),
    service_category: unknownIfBlank(input.service_category),
    city: unknownIfBlank(input.city),
    household_context: unknownIfBlank(input.household_context),
    discovery_channel: unknownIfBlank(input.discovery_channel),
    booking_or_repeat_status: asRepeat(input.booking_or_repeat_status),
    journey_moment: asJourney(input.journey_moment),
    codes: asCodes(input.codes),
    sentiment: asSentiment(input.sentiment),
    review_status: asReview(input.review_status),
    duplicate_of: topDup ? topDup.evidence_id : null,
    duplicate_disposition: topDup ? "include" : null,
    ai_output: null,
    corrected_output: null,
    correction_reason: null,
    exclusion_or_correction_reason: null,
    codebook_version: unknownIfBlank(input.codebook_version, "v0"),
  };

  // collected_at should not be the literal "unknown"
  if (item.collected_at === "unknown") {
    item.collected_at = todayISODate();
  }

  return {
    ok: true,
    item,
    warnings,
    duplicate_of: topDup ? topDup.evidence_id : null,
  };
}
