import { NextResponse } from "next/server";
import { runCodingBatch } from "@/lib/coding/run";
import { assertWritableOr403 } from "@/lib/mentor-guard";

/** Allow Groq TPM pacing waits inside a single chunk. */
export const maxDuration = 300;
export const runtime = "nodejs";

export async function POST(request: Request) {
  const locked = assertWritableOr403(request);
  if (locked) return locked;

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
