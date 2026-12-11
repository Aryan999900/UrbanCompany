import type {
  AgreementReport,
  DimensionAgreement,
  DisagreementRecord,
  GoldenSet,
  LabelBundle,
} from "@/lib/validation/types";

function sortedCodes(codes: string[]): string[] {
  return [...new Set(codes)].sort();
}

function codesEqual(a: string[], b: string[]): boolean {
  const aa = sortedCodes(a);
  const bb = sortedCodes(b);
  if (aa.length !== bb.length) return false;
  return aa.every((c, i) => c === bb[i]);
}

function normSent(s: string | null): string {
  return s ?? "null";
}

export function compareBundles(
  engine: LabelBundle,
  human: LabelBundle,
): { agreeDims: string[]; disagreeDims: string[] } {
  const checks: Array<[string, boolean]> = [
    ["codes", codesEqual(engine.codes, human.codes)],
    ["journey_moment", engine.journey_moment === human.journey_moment],
    [
      "booking_or_repeat_status",
      engine.booking_or_repeat_status === human.booking_or_repeat_status,
    ],
    ["sentiment", normSent(engine.sentiment) === normSent(human.sentiment)],
    ["service_category", engine.service_category === human.service_category],
  ];
  const agreeDims = checks.filter(([, ok]) => ok).map(([d]) => d);
  const disagreeDims = checks.filter(([, ok]) => !ok).map(([d]) => d);
  return { agreeDims, disagreeDims };
}

const ROOT_CAUSES: Record<string, string> = {
  "EV-0001": "prompt/heuristic gap — price cues not in lexical map",
  "EV-0003": "ambiguity + polarity leak — 'subscription' cues flipped satisfaction",
  "EV-0006": "lexical false positive — 'professional'/'booked' triggered habit/satisfied",
  "EV-0007": "under-coding — scam language needed trust + dissatisfied",
  "EV-0008": "polarity inversion — 'quality' token fired outcome_satisfied",
  "EV-0010": "unknown vs not_stated convention — missing context not ignorance",
  "EV-0014": "lexical false positive — 'issues' negated still fired trust break",
  "EV-0022": "missing context — local-plumber trust story attributed to UC",
  "EV-0027": "source-class error — company KPI coded as customer habit",
};

export function buildAgreementReport(golden: GoldenSet): AgreementReport {
  const dims = [
    "codes",
    "journey_moment",
    "booking_or_repeat_status",
    "sentiment",
    "service_category",
  ] as const;

  const dimStats: Record<string, { agree: number; disagree_ids: string[] }> =
    Object.fromEntries(
      dims.map((d) => [d, { agree: 0, disagree_ids: [] as string[] }]),
    );

  const disagreements: DisagreementRecord[] = [];
  let overallAgree = 0;

  for (const item of golden.items) {
    const { disagreeDims } = compareBundles(item.engine, item.human);
    for (const d of dims) {
      if (!disagreeDims.includes(d)) dimStats[d].agree += 1;
      else dimStats[d].disagree_ids.push(item.evidence_id);
    }
    if (disagreeDims.length === 0) {
      overallAgree += 1;
    } else {
      disagreements.push({
        evidence_id: item.evidence_id,
        source_class: item.source_class,
        dimensions: disagreeDims,
        engine: item.engine,
        human: item.human,
        root_cause:
          ROOT_CAUSES[item.evidence_id] ??
          "reviewed disagreement — see item notes",
        notes: item.notes,
      });
    }
  }

  const n = golden.items.length;
  const by_dimension: DimensionAgreement[] = dims.map((dimension) => {
    const agree = dimStats[dimension].agree;
    return {
      dimension,
      agree,
      total: n,
      rate: n === 0 ? 0 : Number((agree / n).toFixed(3)),
      disagree_ids: dimStats[dimension].disagree_ids,
    };
  });

  const stratification: Record<string, number> = {};
  for (const item of golden.items) {
    stratification[item.source_class] =
      (stratification[item.source_class] ?? 0) + 1;
  }

  return {
    version: "agreement-v1",
    wave: golden.wave,
    generated_at: new Date().toISOString(),
    n,
    sample_size_caveat: golden.sample_size_caveat,
    overall_exact: {
      agree: overallAgree,
      total: n,
      rate: n === 0 ? 0 : Number((overallAgree / n).toFixed(3)),
    },
    by_dimension,
    disagreements,
    stratification,
  };
}
