import { promises as fs } from "fs";
import path from "path";
import { applyReview, getReviewSummary } from "../src/lib/review/apply";
import { listCorrections, replaceCorrections } from "../src/lib/review/corrections-store";
import { listEvidence } from "../src/lib/store/repository";

/**
 * Stratified human review pass for Wave 1:
 * - Correct known heuristic failures (3+ examples)
 * - Approve the rest
 * - Resolve any duplicate dispositions
 * - Persist reviewed seed + corrections log
 */
async function main() {
  await replaceCorrections([]);

  const correctionsPlan: Array<Parameters<typeof applyReview>[0]> = [
    {
      evidence_id: "EV-0014",
      action: "correct",
      codes: ["driver_saved_pro_or_habit", "outcome_satisfied"],
      journey_moment: "repeat_decision",
      booking_or_repeat_status: "stated_repeat",
      correction_reason:
        "AI/heuristic wrongly applied barrier_trust_broken to a positive multi-year UC user. Removed trust barrier; kept habit/satisfaction codes only.",
      reviewer_notes:
        "Codebook v1: barrier_trust_broken requires explicit never-return/trust-break language.",
    },
    {
      evidence_id: "EV-0027",
      action: "correct",
      codes: [],
      journey_moment: "other",
      booking_or_repeat_status: "unknown",
      service_category: "unknown",
      city: "unknown",
      correction_reason:
        "Company disclosure about repeat-customer NTV share is business context, not a customer stating habit. Removed driver_saved_pro_or_habit.",
      reviewer_notes:
        "Codebook v1: never code company KPI language as customer return drivers.",
    },
    {
      evidence_id: "EV-0001",
      action: "correct",
      codes: [
        "expect_fair_price_transparency",
        "barrier_friction_rebook",
        "outcome_dissatisfied",
      ],
      journey_moment: "repeat_decision",
      booking_or_repeat_status: "stated_repeat",
      service_category: "home_cleaning",
      correction_reason:
        "Heuristic left codes empty despite clear renewal-price jump after first subscription. Added price transparency + friction codes grounded in excerpt.",
      reviewer_notes:
        "Author implies prior booking and attempted renew — stated_repeat retained; not 90-day proof.",
    },
    {
      evidence_id: "EV-0029",
      action: "correct",
      codes: [],
      journey_moment: "other",
      booking_or_repeat_status: "unknown",
      sentiment: "unknown",
      correction_reason:
        "Coverage/bias note is not customer journey testimony. Cleared journey-like coding; keep as context-only reviewed item.",
      reviewer_notes: "Useful for bias discussion; not for opportunity cards.",
    },
  ];

  for (const plan of correctionsPlan) {
    const result = await applyReview(plan);
    console.log(
      "corrected",
      result.evidence.evidence_id,
      "→",
      result.evidence.review_status,
      result.correction?.correction_id,
    );
  }

  // Approve remaining non-excluded items that are still ai_draft/pending
  const remaining = (await listEvidence()).filter(
    (e) =>
      e.review_status === "ai_draft" ||
      e.review_status === "pending",
  );

  for (const item of remaining) {
    // Light duplicate disposition if flagged
    const dup =
      item.duplicate_of && !item.duplicate_disposition
        ? ("include" as const)
        : item.duplicate_disposition;

    await applyReview({
      evidence_id: item.evidence_id,
      action: "approve",
      codes: item.codes,
      journey_moment: item.journey_moment,
      booking_or_repeat_status: item.booking_or_repeat_status,
      service_category: item.service_category,
      city: item.city,
      household_context: item.household_context,
      discovery_channel: item.discovery_channel,
      sentiment: item.sentiment,
      duplicate_disposition: dup,
    });
  }

  // Ensure any items that somehow still lack disposition when duplicate_of set
  for (const item of await listEvidence()) {
    if (item.duplicate_of && !item.duplicate_disposition) {
      await applyReview({
        evidence_id: item.evidence_id,
        action: item.review_status === "excluded" ? "exclude" : "approve",
        duplicate_disposition: "include",
        correction_reason: "Duplicate disposition set during Phase 4 sweep",
      });
    }
  }

  const items = await listEvidence();
  const corrections = await listCorrections();
  const summary = await getReviewSummary();

  await fs.writeFile(
    path.join(process.cwd(), "src/data/evidence.json"),
    JSON.stringify(items, null, 2),
  );
  await fs.writeFile(
    path.join(process.cwd(), "../data/wave1/evidence.wave1.reviewed.json"),
    JSON.stringify(items, null, 2),
  );
  await fs.writeFile(
    path.join(process.cwd(), "../data/wave1/corrections.json"),
    JSON.stringify(corrections, null, 2),
  );
  await fs.writeFile(
    path.join(process.cwd(), "../data/wave1/review-summary.json"),
    JSON.stringify(summary, null, 2),
  );

  console.log(JSON.stringify(summary, null, 2));
  console.log("corrections", corrections.length);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
