import { NextResponse } from "next/server";
import type { SourceRegisterEntry } from "@/lib/types";
import { listSources, upsertSource } from "@/lib/store/repository";

export const runtime = "nodejs";

export async function GET() {
  const sources = await listSources();
  return NextResponse.json({ sources });
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<SourceRegisterEntry>;
  if (!body.source_id || !body.source_class || !body.platform) {
    return NextResponse.json(
      { error: "source_id, source_class, and platform are required" },
      { status: 400 },
    );
  }

  const entry: SourceRegisterEntry = {
    source_id: body.source_id,
    source_class: body.source_class,
    platform: body.platform,
    query_or_selection_rule: body.query_or_selection_rule ?? "",
    date_window: body.date_window ?? "2023-01-01_to_collection_date",
    access_method: body.access_method ?? "manual",
    permission_check: body.permission_check ?? "pass",
    permission_notes: body.permission_notes,
    found: body.found ?? 0,
    screened: body.screened ?? 0,
    included: body.included ?? 0,
    excluded: body.excluded ?? 0,
    exclusion_reasons: body.exclusion_reasons ?? [],
  };

  const saved = await upsertSource(entry);
  return NextResponse.json({ source: saved }, { status: 201 });
}
