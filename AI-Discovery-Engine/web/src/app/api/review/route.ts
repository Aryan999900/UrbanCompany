import { NextResponse } from "next/server";
import { applyReview, getReviewSummary } from "@/lib/review/apply";
import type { ReviewRequest } from "@/lib/review/types";
import { assertWritableOr403 } from "@/lib/mentor-guard";

export async function GET() {
  const summary = await getReviewSummary();
  return NextResponse.json(summary);
}

export async function POST(request: Request) {
  const locked = assertWritableOr403(request);
  if (locked) return locked;

  const body = (await request.json()) as ReviewRequest;
  if (!body.evidence_id || !body.action) {
    return NextResponse.json(
      { error: "evidence_id and action are required" },
      { status: 400 },
    );
  }
  if (!["approve", "correct", "exclude"].includes(body.action)) {
    return NextResponse.json({ error: "invalid action" }, { status: 400 });
  }

  try {
    const result = await applyReview(body);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "review_failed" },
      { status: 400 },
    );
  }
}
