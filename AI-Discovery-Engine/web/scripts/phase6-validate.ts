import { promises as fs } from "fs";
import path from "path";
import { buildAgreementReport } from "../src/lib/validation/agreement";
import { buildEvidenceLogSnapshot } from "../src/lib/validation/build";
import { buildSynthesis } from "../src/lib/synthesis/build";
import type { EvidenceItem, SourceRegisterEntry } from "../src/lib/types";
import type {
  CorrectionExamplesPack,
  GoldenSet,
  QualityChecklist,
} from "../src/lib/validation/types";

const root = path.join(process.cwd(), "..");
const wave1 = path.join(root, "data/wave1");
const webData = path.join(process.cwd(), "src/data");

type Correction = {
  correction_id: string;
  evidence_id: string;
  corrected_at: string;
  action: string;
  original_ai_output: string | null;
  original_codes: string[];
  corrected_codes: string[];
  original_journey_moment: string;
  corrected_journey_moment: string;
  original_repeat_status: string;
  corrected_repeat_status: string;
  reason: string;
  reviewer_notes: string;
};

/** Golden-set driven store fixes (Phase 6 quality). */
const STORE_FIXES: Record<
  string,
  {
    codes: string[];
    journey_moment?: string;
    booking_or_repeat_status?: string;
    sentiment?: string | null;
    service_category?: string;
    reason: string;
  }
> = {
  "EV-0003": {
    codes: [
      "barrier_friction_rebook",
      "outcome_unresolved",
      "outcome_dissatisfied",
    ],
    reason:
      "Golden set: removed false outcome_satisfied; added friction + dissatisfied from incomplete cleaning / failed bulk updates.",
  },
  "EV-0006": {
    codes: [
      "barrier_trust_broken",
      "barrier_friction_rebook",
      "outcome_dissatisfied",
    ],
    reason:
      "Golden set: removed false habit/satisfied codes on explicit never-return cancellation story.",
  },
  "EV-0007": {
    codes: ["alt_local_pro", "barrier_trust_broken", "outcome_dissatisfied"],
    reason:
      "Golden set: under-coded scam/AC failure — added trust break + dissatisfied.",
  },
  "EV-0008": {
    codes: ["outcome_dissatisfied"],
    reason:
      "Golden set: polarity inversion — 'unacceptable/disappointing' is outcome_dissatisfied.",
  },
  "EV-0010": {
    codes: ["outcome_satisfied"],
    booking_or_repeat_status: "not_stated",
    reason:
      "Golden set: prefer not_stated over unknown when repeat intent is simply omitted.",
  },
  "EV-0022": {
    codes: ["outcome_satisfied"],
    service_category: "multi_category",
    reason:
      "Golden set: removed false barrier_trust_broken (local plumbers, not UC); multi-category services.",
  },
};

async function main() {
  const [
    golden,
    correctionsPack,
    checklist,
    evidence,
    sources,
    existingCorrections,
  ] = await Promise.all([
    fs
      .readFile(path.join(wave1, "golden-set.json"), "utf8")
      .then((r) => JSON.parse(r) as GoldenSet),
    fs
      .readFile(path.join(wave1, "correction-examples-pack.json"), "utf8")
      .then((r) => JSON.parse(r) as CorrectionExamplesPack),
    fs
      .readFile(path.join(wave1, "quality-checklist.json"), "utf8")
      .then((r) => JSON.parse(r) as QualityChecklist),
    fs
      .readFile(path.join(wave1, "evidence.wave1.reviewed.json"), "utf8")
      .then((r) => JSON.parse(r) as EvidenceItem[]),
    fs
      .readFile(path.join(wave1, "source-register.wave1.json"), "utf8")
      .then((r) => JSON.parse(r) as SourceRegisterEntry[]),
    fs
      .readFile(path.join(wave1, "corrections.json"), "utf8")
      .then((r) => JSON.parse(r) as Correction[]),
  ]);

  const now = new Date().toISOString();
  const nextCorrections = [...existingCorrections];
  let corrN = existingCorrections.length;

  const updated = evidence.map((item) => {
    const fix = STORE_FIXES[item.evidence_id];
    if (!fix) return item;

    const already = nextCorrections.some(
      (c) =>
        c.evidence_id === item.evidence_id &&
        c.reason.startsWith("Golden set:"),
    );
    if (!already) {
      corrN += 1;
      nextCorrections.push({
        correction_id: `CORR-${String(corrN).padStart(3, "0")}`,
        evidence_id: item.evidence_id,
        corrected_at: now,
        action: "correct",
        original_ai_output: item.ai_output,
        original_codes: [...item.codes],
        corrected_codes: [...fix.codes],
        original_journey_moment: item.journey_moment,
        corrected_journey_moment: fix.journey_moment ?? item.journey_moment,
        original_repeat_status: item.booking_or_repeat_status,
        corrected_repeat_status:
          fix.booking_or_repeat_status ?? item.booking_or_repeat_status,
        reason: fix.reason,
        reviewer_notes: "Applied during Phase 6 golden-set quality pass.",
      });
    }

    return {
      ...item,
      codes: fix.codes,
      journey_moment: (fix.journey_moment ??
        item.journey_moment) as EvidenceItem["journey_moment"],
      booking_or_repeat_status: (fix.booking_or_repeat_status ??
        item.booking_or_repeat_status) as EvidenceItem["booking_or_repeat_status"],
      sentiment: (fix.sentiment ??
        item.sentiment) as EvidenceItem["sentiment"],
      service_category: fix.service_category ?? item.service_category,
      review_status: "corrected" as const,
      correction_reason: fix.reason,
      corrected_output: JSON.stringify({
        codes: fix.codes,
        journey_moment: fix.journey_moment ?? item.journey_moment,
        booking_or_repeat_status:
          fix.booking_or_repeat_status ?? item.booking_or_repeat_status,
        sentiment: fix.sentiment ?? item.sentiment,
        service_category: fix.service_category ?? item.service_category,
        phase: "phase6_golden_set",
      }),
      codebook_version: "v1",
    };
  });

  const agreement = buildAgreementReport(golden);
  const log = buildEvidenceLogSnapshot({
    evidence: updated,
    sources,
    golden,
    corrections: correctionsPack,
    checklist,
  });

  const snap = buildSynthesis(updated, sources, "v1");

  await fs.writeFile(
    path.join(wave1, "evidence.wave1.reviewed.json"),
    JSON.stringify(updated, null, 2),
  );
  await fs.writeFile(
    path.join(wave1, "corrections.json"),
    JSON.stringify(nextCorrections, null, 2),
  );
  await fs.writeFile(
    path.join(wave1, "golden-set-agreement.json"),
    JSON.stringify(agreement, null, 2),
  );
  await fs.writeFile(
    path.join(wave1, "evidence-log.wave1.json"),
    JSON.stringify(log, null, 2),
  );
  await fs.writeFile(
    path.join(wave1, "synthesis.wave1.json"),
    JSON.stringify(snap, null, 2),
  );
  await fs.writeFile(
    path.join(wave1, "opportunity-brief.wave1.json"),
    JSON.stringify(snap.brief, null, 2),
  );
  await fs.writeFile(
    path.join(wave1, "review-summary.json"),
    JSON.stringify(
      {
        wave: "wave1",
        total: updated.length,
        reviewed: updated.filter((e) => e.review_status === "reviewed").length,
        corrected: updated.filter((e) => e.review_status === "corrected")
          .length,
        excluded: updated.filter((e) => e.review_status === "excluded").length,
        ai_draft: updated.filter((e) => e.review_status === "ai_draft").length,
        corrections: nextCorrections.length,
        ready_for_synthesis: updated.every((e) =>
          ["reviewed", "corrected", "excluded"].includes(e.review_status),
        ),
        phase6_golden_set: true,
      },
      null,
      2,
    ),
  );

  // App seeds
  await fs.writeFile(
    path.join(webData, "evidence.json"),
    JSON.stringify(updated, null, 2),
  );
  await fs.writeFile(
    path.join(webData, "corrections.json"),
    JSON.stringify(nextCorrections, null, 2),
  );
  await fs.writeFile(
    path.join(webData, "golden-set.json"),
    JSON.stringify(golden, null, 2),
  );
  await fs.writeFile(
    path.join(webData, "golden-set-agreement.json"),
    JSON.stringify(agreement, null, 2),
  );
  await fs.writeFile(
    path.join(webData, "correction-examples-pack.json"),
    JSON.stringify(correctionsPack, null, 2),
  );
  await fs.writeFile(
    path.join(webData, "quality-checklist.json"),
    JSON.stringify(checklist, null, 2),
  );
  await fs.writeFile(
    path.join(webData, "evidence-log.json"),
    JSON.stringify(log, null, 2),
  );
  await fs.writeFile(
    path.join(webData, "synthesis.json"),
    JSON.stringify(snap, null, 2),
  );

  // Reset ephemeral store so next boot picks new seed
  const storeEvidence = path.join(process.cwd(), "data/store/evidence.json");
  const storeCorrections = path.join(
    process.cwd(),
    "data/store/corrections.json",
  );
  try {
    await fs.unlink(storeEvidence);
  } catch {
    /* ok */
  }
  try {
    await fs.unlink(storeCorrections);
  } catch {
    /* ok */
  }

  console.log(
    JSON.stringify(
      {
        overall: agreement.overall_exact,
        by_dimension: agreement.by_dimension.map((d) => ({
          d: d.dimension,
          agree: `${d.agree}/${d.total}`,
        })),
        disagreements: agreement.disagreements.map((d) => d.evidence_id),
        corrections: nextCorrections.length,
        opportunities: snap.opportunities.map((o) => ({
          id: o.opportunity_id,
          rank: o.priority_rank,
          n: o.evidence_footprint.public_item_count,
        })),
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
