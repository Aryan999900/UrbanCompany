import type { EvidenceItem } from "@/lib/types";
import type { CodingDraft } from "@/lib/coding/schema";

/**
 * Deterministic offline coder for smoke tests when no LLM key is configured.
 * Still produces observation vs interpretation and respects unknown discipline.
 */
export function heuristicCode(item: EvidenceItem): CodingDraft {
  const t = item.content_excerpt.toLowerCase();
  const codes: string[] = [];
  let journey = item.journey_moment;
  let repeat = item.booking_or_repeat_status;
  let sentiment = item.sentiment;

  if (/local (society )?guy|neighbour|whatsapp|regular technician/.test(t)) {
    codes.push("alt_local_pro");
  }
  if (/society|neighbour/.test(t)) {
    codes.push("alt_neighbour_family_referral");
  }
  if (/will not|won't|never|uninstalled|stopped|avoid|not use .+ again/.test(t)) {
    codes.push("barrier_trust_broken");
    if (repeat === "unknown" || repeat === "not_stated") {
      repeat = "stated_non_return";
    }
    journey = journey === "unknown" ? "repeat_decision" : journey;
  }
  if (
    /years|rebook|only book with him|have been using|using their .+ for years|go to for any/.test(
      t,
    )
  ) {
    codes.push("driver_saved_pro_or_habit");
    if (repeat === "unknown" || repeat === "not_stated") {
      repeat = "stated_repeat";
    }
    journey = journey === "unknown" ? "repeat_decision" : journey;
  }
  if (/reschedul|cancel|didn'?t arrive|no one arrived|not turn up/.test(t)) {
    codes.push("barrier_friction_rebook");
    journey = journey === "unknown" ? "booking" : journey;
  }
  if (/complaint|refund|customer (care|service|support)|chatbot/.test(t)) {
    codes.push("outcome_unresolved");
    journey = journey === "unknown" ? "follow_up" : journey;
  }
  if (/checklist|photos|summary|after the job|what was actually done/.test(t)) {
    codes.push("expect_post_job_proof");
    journey = journey === "unknown" ? "service_completion" : journey;
  }
  if (/damage|broke|untrained|pathetic|horrible|worst|fraud/.test(t)) {
    codes.push("outcome_dissatisfied");
    sentiment = sentiment ?? "negative";
  }
  if (/excellent|professional|reliable|great experience|good and quick/.test(t)) {
    codes.push("outcome_satisfied");
    sentiment = sentiment ?? "positive";
  }
  if (/company disclosure|repeat customers|net transaction value|ntv/.test(t)) {
    journey = "other";
    repeat = "unknown";
  }
  if (/creator review/.test(t)) {
    codes.push("insufficient");
  }

  const refused: string[] = [];
  if (!/bengaluru|bangalore|mumbai|delhi|nagpur|gurgaon|navi mumbai/i.test(t)) {
    refused.push("city:not_in_excerpt");
  }
  if (!/again|never|years|stopped|rebook/i.test(t) && repeat === "unknown") {
    refused.push("repeat_status:not_stated_in_excerpt");
  }

  return {
    evidence_id: item.evidence_id,
    observed_statement: item.content_excerpt.slice(0, 320),
    interpretation:
      codes.length > 0
        ? `Heuristic draft suggests codes [${codes.join(", ")}] from explicit lexical cues only; not a validated finding.`
        : "Heuristic draft found no strong codebook cues; left mostly unknown.",
    journey_moment: journey,
    codes: [...new Set(codes)],
    sentiment,
    booking_or_repeat_status: repeat,
    service_category: item.service_category,
    city: item.city,
    household_context: item.household_context,
    discovery_channel: item.discovery_channel,
    confidence_notes:
      "heuristic_v1 offline coder — replace with LLM when API keys are set",
    refused_inferences: refused,
  };
}
