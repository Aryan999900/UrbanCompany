import { NextResponse } from "next/server";
import { buildCoverageSnapshot } from "@/lib/coverage";
import { listEvidence, listSources } from "@/lib/store/repository";

export async function GET() {
  const [sources, evidence] = await Promise.all([
    listSources(),
    listEvidence(),
  ]);
  const snapshot = buildCoverageSnapshot(sources, evidence, "wave2");
  return NextResponse.json(snapshot);
}
