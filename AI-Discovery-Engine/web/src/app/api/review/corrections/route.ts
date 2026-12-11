import { NextResponse } from "next/server";
import { listCorrections } from "@/lib/review/corrections-store";

export async function GET() {
  const corrections = await listCorrections();
  return NextResponse.json({
    count: corrections.length,
    corrections,
  });
}
