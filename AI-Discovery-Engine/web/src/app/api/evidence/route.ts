import { NextResponse } from "next/server";
import {
  importEvidenceBatch,
  listEvidence,
} from "@/lib/store/repository";
import type { EvidenceInput } from "@/lib/store/evidence-input";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sourceId = searchParams.get("source_id");
  const status = searchParams.get("review_status");
  const q = searchParams.get("q")?.toLowerCase();

  let evidence = await listEvidence();
  if (sourceId) {
    evidence = evidence.filter((e) => e.source_id === sourceId);
  }
  if (status) {
    evidence = evidence.filter((e) => e.review_status === status);
  }
  if (q) {
    evidence = evidence.filter(
      (e) =>
        e.content_excerpt.toLowerCase().includes(q) ||
        e.evidence_id.toLowerCase().includes(q) ||
        e.source_locator.toLowerCase().includes(q),
    );
  }

  return NextResponse.json({
    count: evidence.length,
    evidence,
  });
}

export async function POST(request: Request) {
  const body = (await request.json()) as EvidenceInput;
  const { results, accepted } = await importEvidenceBatch([body]);
  const result = results[0];
  if (!result?.ok) {
    return NextResponse.json(result, { status: 400 });
  }
  return NextResponse.json(
    { result, evidence: accepted[0] },
    { status: 201 },
  );
}
