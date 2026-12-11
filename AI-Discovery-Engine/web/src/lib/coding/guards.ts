import type { EvidenceItem } from "@/lib/types";
import type { CodingDraft } from "@/lib/coding/schema";
import codebook from "@/data/codebook.v0.json";

const ALLOWED_CODES = new Set(
  (codebook.dimensions as { codes: { code: string }[] }[]).flatMap((d) =>
    d.codes.map((c) => c.code),
  ),
);

const JOURNEY = new Set([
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

const REPEAT = new Set([
  "stated_repeat",
  "stated_non_return",
  "not_stated",
  "unknown",
  "insufficient_timing",
]);

const SENTIMENT = new Set([
  "positive",
  "negative",
  "mixed",
  "neutral",
  "unknown",
]);

function excerptHas(excerpt: string, value: string): boolean {
  if (!value || value === "unknown") return false;
  return excerpt.toLowerCase().includes(value.toLowerCase());
}

function hasRepeatSupport(excerpt: string, status: string): boolean {
  const t = excerpt.toLowerCase();
  if (status === "stated_repeat") {
    return (
      /\b(years|again|rebook|re-book|only book with him|go to|using .+ since|for years|book with him since)\b/i.test(
        t,
      ) || /\bi (have been|ve been) using\b/i.test(t)
    );
  }
  if (status === "stated_non_return") {
    return (
      /\b(will not|won't|never|stopped|uninstalled|not use|avoid|local (person|guy|technician)|regular technician)\b/i.test(
        t,
      ) || /\bnot .+ again\b/i.test(t)
    );
  }
  return true;
}

/**
 * Post-check: strip unsupported inferences; enforce evidence_id match.
 */
export function applyCodingGuards(
  item: EvidenceItem,
  draft: CodingDraft,
): { draft: CodingDraft; notes: string[]; ok: boolean } {
  const notes: string[] = [];
  const next: CodingDraft = { ...draft, codes: [...draft.codes] };
  const excerpt = item.content_excerpt;

  if (next.evidence_id !== item.evidence_id) {
    notes.push(
      `evidence_id mismatch (got ${next.evidence_id}); corrected to ${item.evidence_id}`,
    );
    next.evidence_id = item.evidence_id;
  }

  if (!next.observed_statement.trim()) {
    notes.push("missing observed_statement; filled from excerpt trim");
    next.observed_statement = excerpt.slice(0, 280);
  }

  if (!JOURNEY.has(next.journey_moment)) {
    notes.push(`invalid journey_moment ${next.journey_moment} → unknown`);
    next.journey_moment = "unknown";
  }

  if (!REPEAT.has(next.booking_or_repeat_status)) {
    notes.push(
      `invalid booking_or_repeat_status ${next.booking_or_repeat_status} → unknown`,
    );
    next.booking_or_repeat_status = "unknown";
  }

  if (
    next.sentiment &&
    next.sentiment !== null &&
    !SENTIMENT.has(next.sentiment)
  ) {
    notes.push(`invalid sentiment → null`);
    next.sentiment = null;
  }

  next.codes = next.codes.filter((code) => {
    if (ALLOWED_CODES.has(code) || JOURNEY.has(code)) return true;
    notes.push(`removed unknown code: ${code}`);
    return false;
  });

  // Block demographic / context inference unless explicit in excerpt
  for (const field of [
    "city",
    "household_context",
    "discovery_channel",
    "service_category",
  ] as const) {
    const proposed = next[field];
    if (!proposed || proposed === "unknown") {
      next[field] = "unknown";
      continue;
    }
    // Keep pre-existing curated value if AI echoes it
    if (item[field] !== "unknown" && item[field] === proposed) continue;
    if (!excerptHas(excerpt, proposed) && item[field] === "unknown") {
      notes.push(`blocked inferred ${field}=${proposed}`);
      next.refused_inferences = [
        ...next.refused_inferences,
        `${field}:${proposed}`,
      ];
      next[field] = "unknown";
    }
  }

  // Prefer existing curated non-unknown metadata when AI says unknown
  for (const field of [
    "city",
    "household_context",
    "discovery_channel",
    "service_category",
  ] as const) {
    if (next[field] === "unknown" && item[field] !== "unknown") {
      next[field] = item[field];
    }
  }

  if (
    (next.booking_or_repeat_status === "stated_repeat" ||
      next.booking_or_repeat_status === "stated_non_return") &&
    !hasRepeatSupport(excerpt, next.booking_or_repeat_status)
  ) {
    notes.push(
      `blocked unsupported ${next.booking_or_repeat_status}; set unknown`,
    );
    next.refused_inferences = [
      ...next.refused_inferences,
      `booking_or_repeat_status:${next.booking_or_repeat_status}`,
    ];
    next.booking_or_repeat_status =
      item.booking_or_repeat_status !== "unknown"
        ? item.booking_or_repeat_status
        : "unknown";
  }

  // Prefer curated repeat status when already set from Wave 1 screening
  if (
    item.booking_or_repeat_status !== "unknown" &&
    item.booking_or_repeat_status !== "not_stated" &&
    next.booking_or_repeat_status === "unknown"
  ) {
    next.booking_or_repeat_status = item.booking_or_repeat_status;
  }

  if (!next.interpretation.trim()) {
    next.interpretation =
      "Interpretation withheld — insufficient explicit detail beyond observation.";
  }

  return { draft: next, notes, ok: true };
}
