import { NextResponse } from "next/server";
import correctionPack from "@/data/correction-examples-pack.json";
import golden from "@/data/golden-set.json";
import checklist from "@/data/quality-checklist.json";
import { listEvidence, listSources } from "@/lib/store/repository";
import { buildEvidenceLogSnapshot } from "@/lib/validation/build";
import type {
  CorrectionExamplesPack,
  GoldenSet,
  QualityChecklist,
} from "@/lib/validation/types";

export async function GET() {
  const [evidence, sources] = await Promise.all([
    listEvidence(),
    listSources(),
  ]);
  const snapshot = buildEvidenceLogSnapshot({
    evidence,
    sources,
    golden: golden as GoldenSet,
    corrections: correctionPack as CorrectionExamplesPack,
    checklist: checklist as QualityChecklist,
  });
  return NextResponse.json(snapshot);
}
