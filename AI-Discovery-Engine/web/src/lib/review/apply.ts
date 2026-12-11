import type { EvidenceItem, ReviewStatus } from "@/lib/types";
import {
  appendCorrection,
  listCorrections,
} from "@/lib/review/corrections-store";
import type {
  CorrectionRecord,
  ReviewRequest,
  ReviewSummary,
} from "@/lib/review/types";
import {
  getEvidenceById,
  listEvidence,
  updateEvidence,
} from "@/lib/store/repository";

function nextCorrectionId(existing: CorrectionRecord[]): string {
  const max = existing.reduce((acc, c) => {
    const n = Number.parseInt(c.correction_id.replace(/^CORR-/, ""), 10);
    return Number.isFinite(n) && n > acc ? n : acc;
  }, 0);
  return `CORR-${String(max + 1).padStart(3, "0")}`;
}

function codesChanged(a: string[], b: string[]): boolean {
  const as = [...a].sort().join("|");
  const bs = [...b].sort().join("|");
  return as !== bs;
}

export async function applyReview(
  req: ReviewRequest,
): Promise<{ evidence: EvidenceItem; correction?: CorrectionRecord }> {
  const item = await getEvidenceById(req.evidence_id);
  if (!item) {
    throw new Error(`Evidence not found: ${req.evidence_id}`);
  }

  const nextCodes = req.codes ?? item.codes;
  const nextJourney = req.journey_moment ?? item.journey_moment;
  const nextRepeat =
    req.booking_or_repeat_status ?? item.booking_or_repeat_status;

  let review_status: ReviewStatus;
  let correction_reason = item.correction_reason;
  let corrected_output = item.corrected_output;
  let exclusion_or_correction_reason = item.exclusion_or_correction_reason;
  let correction: CorrectionRecord | undefined;

  if (req.action === "exclude") {
    review_status = "excluded";
    exclusion_or_correction_reason =
      req.exclusion_or_correction_reason ||
      req.correction_reason ||
      "Excluded during human review";
  } else if (req.action === "approve") {
    review_status = "reviewed";
    correction_reason = null;
    // Keep prior corrected_output if any; approval of current labels
  } else {
    // correct
    const materiallyChanged =
      codesChanged(item.codes, nextCodes) ||
      item.journey_moment !== nextJourney ||
      item.booking_or_repeat_status !== nextRepeat ||
      (req.service_category !== undefined &&
        req.service_category !== item.service_category) ||
      (req.city !== undefined && req.city !== item.city);

    review_status = materiallyChanged ? "corrected" : "reviewed";
    correction_reason =
      req.correction_reason ||
      "Human correction applied during Phase 4 review";
    corrected_output = JSON.stringify({
      codes: nextCodes,
      journey_moment: nextJourney,
      booking_or_repeat_status: nextRepeat,
      service_category: req.service_category ?? item.service_category,
      city: req.city ?? item.city,
      household_context: req.household_context ?? item.household_context,
      discovery_channel: req.discovery_channel ?? item.discovery_channel,
      sentiment: req.sentiment !== undefined ? req.sentiment : item.sentiment,
      reviewer_notes: req.reviewer_notes ?? null,
    });

    if (materiallyChanged) {
      const existing = await listCorrections();
      correction = {
        correction_id: nextCorrectionId(existing),
        evidence_id: item.evidence_id,
        corrected_at: new Date().toISOString(),
        action: "correct",
        original_ai_output: item.ai_output,
        original_codes: item.codes,
        corrected_codes: nextCodes,
        original_journey_moment: item.journey_moment,
        corrected_journey_moment: nextJourney,
        original_repeat_status: item.booking_or_repeat_status,
        corrected_repeat_status: nextRepeat,
        reason: correction_reason,
        reviewer_notes: req.reviewer_notes,
      };
      await appendCorrection(correction);
    }
  }

  const updated = await updateEvidence(item.evidence_id, {
    codes: nextCodes,
    journey_moment: nextJourney,
    booking_or_repeat_status: nextRepeat,
    service_category: req.service_category ?? item.service_category,
    city: req.city ?? item.city,
    household_context: req.household_context ?? item.household_context,
    discovery_channel: req.discovery_channel ?? item.discovery_channel,
    sentiment: req.sentiment !== undefined ? req.sentiment : item.sentiment,
    duplicate_disposition:
      req.duplicate_disposition !== undefined
        ? req.duplicate_disposition
        : item.duplicate_disposition,
    review_status,
    correction_reason,
    corrected_output,
    exclusion_or_correction_reason,
    codebook_version: "v1",
  });

  if (!updated) throw new Error("Failed to update evidence");
  return { evidence: updated, correction };
}

export async function getReviewSummary(): Promise<ReviewSummary> {
  const items = await listEvidence();
  const corrections = await listCorrections();
  const by_status = {
    pending: 0,
    ai_draft: 0,
    reviewed: 0,
    corrected: 0,
    excluded: 0,
  } as Record<ReviewStatus, number>;

  for (const item of items) {
    by_status[item.review_status] = (by_status[item.review_status] ?? 0) + 1;
  }

  const synthesisPool = items.filter((e) => e.review_status !== "excluded");
  const sample = synthesisPool;
  const unknowns_audit = {
    sample_size: sample.length,
    city_unknown: sample.filter((e) => e.city === "unknown").length,
    household_unknown: sample.filter((e) => e.household_context === "unknown")
      .length,
    discovery_unknown: sample.filter((e) => e.discovery_channel === "unknown")
      .length,
    repeat_unknown_or_not_stated: sample.filter(
      (e) =>
        e.booking_or_repeat_status === "unknown" ||
        e.booking_or_repeat_status === "not_stated",
    ).length,
  };

  const blocking_ai_drafts = by_status.ai_draft + by_status.pending;

  return {
    total: items.length,
    by_status,
    corrections: corrections.length,
    duplicates_with_disposition: items.filter(
      (e) => e.duplicate_of && e.duplicate_disposition,
    ).length,
    unknowns_audit,
    ready_for_synthesis: blocking_ai_drafts === 0,
    blocking_ai_drafts,
  };
}
