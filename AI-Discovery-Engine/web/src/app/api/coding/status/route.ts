import { NextResponse } from "next/server";
import { getCodingStatus } from "@/lib/coding/run";
import { listEvidence } from "@/lib/store/repository";

export async function GET() {
  const evidence = await listEvidence();
  return NextResponse.json(getCodingStatus(evidence));
}
