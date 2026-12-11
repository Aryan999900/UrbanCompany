import { NextResponse } from "next/server";
import { assertWritableOr403 } from "@/lib/mentor-guard";
import { resetStoreFromSeed } from "@/lib/store/repository";

export const runtime = "nodejs";

/** Dev helper — resets file store to Phase 1 seed fixtures. */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_STORE_RESET !== "true") {
    return NextResponse.json(
      { error: "Store reset disabled in production" },
      { status: 403 },
    );
  }
  const locked = assertWritableOr403(request);
  if (locked) return locked;

  await resetStoreFromSeed();
  return NextResponse.json({ ok: true });
}
