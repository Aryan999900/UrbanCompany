import { NextResponse } from "next/server";
import { runCodingBatch } from "@/lib/coding/run";

/** Allow Groq TPM pacing waits inside a single chunk. */
export const maxDuration = 300;
export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    evidence_ids?: string[];
    limit?: number;
    force?: boolean;
  };

  const report = await runCodingBatch({
    evidence_ids: body.evidence_ids,
    limit: body.limit,
    force: body.force,
  });

  return NextResponse.json(report);
}
