import { NextResponse } from "next/server";
import { getStoreStatus } from "@/lib/store/repository";

export const runtime = "nodejs";

export async function GET() {
  const status = await getStoreStatus();
  return NextResponse.json({
    ok: true,
    phase: 6,
    corpus: "wave2-groq-1000-plus-wave1-reviewed-30",
    hosting: {
      ui: "vercel",
      backend: "not_required",
      store: status.mode,
    },
    ...status,
  });
}
