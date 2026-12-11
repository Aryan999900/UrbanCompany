import { NextResponse } from "next/server";
import { assertWritableOr403 } from "@/lib/mentor-guard";
import { parseCsv } from "@/lib/store/csv";
import type { EvidenceInput } from "@/lib/store/evidence-input";
import { importEvidenceBatch } from "@/lib/store/repository";

export const runtime = "nodejs";

function rowsToInputs(rows: Record<string, string>[]): EvidenceInput[] {
  return rows.map((row) => ({
    source_id: row.source_id,
    source_locator: row.source_locator,
    published_at: row.published_at || null,
    collected_at: row.collected_at,
    access_method: row.access_method,
    content_excerpt: row.content_excerpt,
    excerpt_is_translation_or_paraphrase:
      row.excerpt_is_translation_or_paraphrase === "true",
    service_category: row.service_category,
    city: row.city,
    household_context: row.household_context,
    discovery_channel: row.discovery_channel,
    booking_or_repeat_status: row.booking_or_repeat_status,
    journey_moment: row.journey_moment,
    codes: row.codes,
    sentiment: row.sentiment || null,
    review_status: row.review_status,
    access_flag: row.access_flag,
    codebook_version: row.codebook_version,
  }));
}

export async function POST(request: Request) {
  const locked = assertWritableOr403(request);
  if (locked) return locked;

  const contentType = request.headers.get("content-type") ?? "";

  let inputs: EvidenceInput[] = [];

  if (contentType.includes("application/json")) {
    const body = await request.json();
    if (Array.isArray(body)) {
      inputs = body as EvidenceInput[];
    } else if (Array.isArray(body.items)) {
      inputs = body.items as EvidenceInput[];
    } else {
      inputs = [body as EvidenceInput];
    }
  } else if (
    contentType.includes("text/csv") ||
    contentType.includes("application/csv")
  ) {
    const text = await request.text();
    inputs = rowsToInputs(parseCsv(text));
  } else if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "multipart field 'file' is required" },
        { status: 400 },
      );
    }
    const text = await file.text();
    if (file.name.endsWith(".json")) {
      const parsed = JSON.parse(text) as EvidenceInput[] | { items: EvidenceInput[] };
      inputs = Array.isArray(parsed) ? parsed : parsed.items;
    } else {
      inputs = rowsToInputs(parseCsv(text));
    }
  } else {
    return NextResponse.json(
      {
        error:
          "Unsupported content-type. Use application/json, text/csv, or multipart/form-data.",
      },
      { status: 415 },
    );
  }

  if (inputs.length === 0) {
    return NextResponse.json({ error: "No items to import" }, { status: 400 });
  }

  const report = await importEvidenceBatch(inputs);
  const accepted = report.results.filter((r) => r.ok).length;
  const rejected = report.results.length - accepted;

  return NextResponse.json({
    accepted,
    rejected,
    results: report.results,
    evidence: report.accepted,
  });
}
