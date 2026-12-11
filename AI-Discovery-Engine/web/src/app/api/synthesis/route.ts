import { NextResponse } from "next/server";
import { buildSynthesis } from "@/lib/synthesis/build";
import { listEvidence, listSources } from "@/lib/store/repository";

export async function GET() {
  const [evidence, sources] = await Promise.all([
    listEvidence(),
    listSources(),
  ]);
  const snapshot = buildSynthesis(evidence, sources, "v1");
  return NextResponse.json(snapshot);
}
