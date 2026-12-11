import type { EvidenceItem, SourceRegisterEntry } from "@/lib/types";
import { buildAgreementReport } from "@/lib/validation/agreement";
import type {
  CorrectionExamplesPack,
  EvidenceLogSnapshot,
  GoldenSet,
  QualityChecklist,
} from "@/lib/validation/types";

const CUSTOMER_VOICE = new Set([
  "app_review",
  "complaint_review",
  "reddit",
  "social",
  "youtube",
]);

export function buildEvidenceLogSnapshot(args: {
  evidence: EvidenceItem[];
  sources: SourceRegisterEntry[];
  golden: GoldenSet;
  corrections: CorrectionExamplesPack;
  checklist: QualityChecklist;
}): EvidenceLogSnapshot {
  const { evidence, sources, golden, corrections, checklist } = args;
  const sourceById = new Map(sources.map((s) => [s.source_id, s]));

  const by_source_class: Record<string, number> = {};
  let customer_voice_n = 0;
  let company_disclosure_n = 0;

  for (const e of evidence) {
    if (e.review_status === "excluded") continue;
    const cls = sourceById.get(e.source_id)?.source_class ?? "other";
    by_source_class[cls] = (by_source_class[cls] ?? 0) + 1;
    if (cls === "company_disclosure") company_disclosure_n += 1;
    else if (CUSTOMER_VOICE.has(cls)) customer_voice_n += 1;
  }

  const agreement = buildAgreementReport(golden);

  return {
    generated_at: new Date().toISOString(),
    wave: golden.wave,
    sources_and_volume: {
      evidence_n: evidence.filter((e) => e.review_status !== "excluded").length,
      by_source_class,
      customer_voice_n,
      company_disclosure_n,
      reviewed_or_corrected: evidence.filter((e) =>
        ["reviewed", "corrected"].includes(e.review_status),
      ).length,
      ai_draft_remaining: evidence.filter((e) => e.review_status === "ai_draft")
        .length,
    },
    golden_set: golden,
    agreement,
    correction_examples: corrections,
    quality_checklist: checklist,
  };
}
