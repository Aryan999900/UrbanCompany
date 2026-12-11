import type { EvidenceItem, SourceClass, SourceRegisterEntry } from "@/lib/types";

export type SourceCoverageRow = {
  source_id: string;
  source_class: SourceClass;
  platform: string;
  permission_check: string;
  date_window: string;
  found: number;
  screened: number;
  included: number;
  excluded: number;
  exclusion_reasons: string[];
  evidence_count: number;
  customer_voice: boolean;
  published_date_min: string | null;
  published_date_max: string | null;
  categories: string[];
  cities_known: string[];
};

export type CoverageSnapshot = {
  generated_at: string;
  wave: string;
  totals: {
    sources: number;
    sources_with_included: number;
    customer_voice_classes: number;
    company_disclosure_items: number;
    evidence_included: number;
    evidence_excluded: number;
  };
  by_class: Record<string, number>;
  by_source: Record<string, number>;
  rows: SourceCoverageRow[];
  bias_notes: string[];
};

function isCustomerVoice(sourceClass: SourceClass): boolean {
  return sourceClass !== "company_disclosure";
}

export function buildCoverageSnapshot(
  sources: SourceRegisterEntry[],
  evidence: EvidenceItem[],
  wave = "wave1",
): CoverageSnapshot {
  const includedEvidence = evidence.filter((e) => e.review_status !== "excluded");
  const excludedEvidence = evidence.filter((e) => e.review_status === "excluded");

  const by_class: Record<string, number> = {};
  const by_source: Record<string, number> = {};
  for (const item of includedEvidence) {
    const source = sources.find((s) => s.source_id === item.source_id);
    const cls = source?.source_class ?? "other";
    by_class[cls] = (by_class[cls] ?? 0) + 1;
    by_source[item.source_id] = (by_source[item.source_id] ?? 0) + 1;
  }

  const rows: SourceCoverageRow[] = sources.map((source) => {
    const items = evidence.filter((e) => e.source_id === source.source_id);
    const included = items.filter((e) => e.review_status !== "excluded");
    const dates = included
      .map((e) => e.published_at)
      .filter((d): d is string => Boolean(d))
      .sort();
    const categories = [
      ...new Set(
        included
          .map((e) => e.service_category)
          .filter((c) => c && c !== "unknown"),
      ),
    ];
    const cities_known = [
      ...new Set(included.map((e) => e.city).filter((c) => c && c !== "unknown")),
    ];

    return {
      source_id: source.source_id,
      source_class: source.source_class,
      platform: source.platform,
      permission_check: source.permission_check,
      date_window: source.date_window,
      found: source.found,
      screened: source.screened,
      included: source.included,
      excluded: source.excluded,
      exclusion_reasons: source.exclusion_reasons,
      evidence_count: included.length,
      customer_voice: isCustomerVoice(source.source_class),
      published_date_min: dates[0] ?? null,
      published_date_max: dates[dates.length - 1] ?? null,
      categories,
      cities_known,
    };
  });

  const classesWithIncluded = new Set(
    rows.filter((r) => r.evidence_count > 0).map((r) => r.source_class),
  );
  const customerVoiceClasses = new Set(
    rows
      .filter((r) => r.customer_voice && r.evidence_count > 0)
      .map((r) => r.source_class),
  );

  return {
    generated_at: new Date().toISOString(),
    wave,
    totals: {
      sources: sources.length,
      sources_with_included: rows.filter((r) => r.evidence_count > 0).length,
      customer_voice_classes: customerVoiceClasses.size,
      company_disclosure_items: includedEvidence.filter((e) => {
        const s = sources.find((x) => x.source_id === e.source_id);
        return s?.source_class === "company_disclosure";
      }).length,
      evidence_included: includedEvidence.length,
      evidence_excluded: excludedEvidence.length,
    },
    by_class,
    by_source,
    rows,
    bias_notes: [
      "Public posts are self-selected and often over-represent strong negative (or promotional) experiences.",
      "Customers who never return and never post are invisible in this corpus.",
      "Trustpilot / complaint forums skew negative relative to app-store aggregate ratings.",
      "Repeat / 90-day status is unknown unless the author states timing.",
      "Item counts are analyzed public items — not customers or prevalence.",
      "Wave 2 corpus uses equal-share caps across Android, iOS, YouTube, Reddit, Mouthshut, and Trustpilot (Trustpilot remains scarce).",
      `Wave coverage: ${classesWithIncluded.size} source classes with included items; ${customerVoiceClasses.size} customer-voice classes.`,
    ],
  };
}
