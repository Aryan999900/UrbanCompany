import { NextResponse } from "next/server";
import type { EvidenceItem } from "@/lib/types";
import { getEvidenceById, updateEvidence } from "@/lib/store/repository";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const item = await getEvidenceById(id);
  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ evidence: item });
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const patch = (await request.json()) as Partial<EvidenceItem>;
  // Never allow rewriting evidence_id via patch
  delete (patch as { evidence_id?: string }).evidence_id;

  const updated = await updateEvidence(id, patch);
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ evidence: updated });
}
