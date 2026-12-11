import codebookJson from "@/data/codebook.v0.json";
import type { Codebook, EvidenceItem } from "@/lib/types";
import { applyCodingGuards } from "@/lib/coding/guards";
import {
  codeWithLlm,
  codeWithLlmBatch,
  resolveProvider,
} from "@/lib/coding/llm";
import { getGroqLimits } from "@/lib/coding/rate-limit";
import type { CodingDraft } from "@/lib/coding/schema";
import {
  CODING_PROMPT_VERSION,
  CODING_SCHEMA_VERSION,
  type StoredAiOutput,
} from "@/lib/coding/schema";
import {
  listEvidence,
  updateEvidence,
} from "@/lib/store/repository";

const codebook = codebookJson as Codebook;

export type CodingItemResult = {
  evidence_id: string;
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  provider?: string;
  model?: string;
  guard_notes?: string[];
  draft_codes?: string[];
};

export type CodingRunReport = {
  prompt_version: string;
  schema_version: string;
  codebook_version: string;
  provider: string;
  model: string;
  railway_required: boolean;
  chunk_size: number;
  processed: number;
  coded: number;
  skipped: number;
  failed: number;
  results: CodingItemResult[];
};

/**
 * Reviews per HTTP /api/coding/run.
 * Groq: batch N reviews in one API call (compact prompt) to save TPD/TPM.
 */
export function getCodingChunkSize(): number {
  const { provider } = resolveProvider();
  const fallback = provider === "groq" ? "6" : "5";
  const n = Number(process.env.CODING_CHUNK_SIZE || fallback);
  const max = provider === "groq" ? 8 : 20;
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : Number(fallback);
}

function aiProviderOf(item: EvidenceItem): string | null {
  if (!item.ai_output) return null;
  try {
    const parsed = JSON.parse(item.ai_output) as { provider?: string };
    return parsed.provider ?? null;
  } catch {
    return null;
  }
}

function shouldSkip(item: EvidenceItem, force: boolean): string | null {
  if (item.review_status === "excluded") return "excluded";
  if (!force && item.review_status === "reviewed") return "already_reviewed";
  if (!force && item.review_status === "corrected") return "already_corrected";
  // Allow upgrading heuristic drafts when a real LLM key is configured
  if (!force && item.review_status === "ai_draft" && item.ai_output) {
    const { provider } = resolveProvider();
    const prior = aiProviderOf(item);
    if (provider !== "heuristic" && prior === "heuristic") return null;
    return "already_ai_draft";
  }
  return null;
}

export async function codeEvidenceItem(
  item: EvidenceItem,
  force = false,
): Promise<{ result: CodingItemResult; item?: EvidenceItem }> {
  const skip = shouldSkip(item, force);
  if (skip) {
    return {
      result: {
        evidence_id: item.evidence_id,
        ok: true,
        skipped: true,
        reason: skip,
      },
    };
  }

  try {
    const llm = await codeWithLlm(item, codebook);
    return persistDraft(item, llm.provider, llm.model, llm.draft, llm.raw_text);
  } catch (err) {
    return {
      result: {
        evidence_id: item.evidence_id,
        ok: false,
        reason: err instanceof Error ? err.message : "coding_failed",
      },
    };
  }
}

async function persistDraft(
  item: EvidenceItem,
  provider: StoredAiOutput["provider"],
  model: string,
  draft: CodingDraft,
  raw_text: string,
): Promise<{ result: CodingItemResult; item?: EvidenceItem }> {
  const guarded = applyCodingGuards(item, draft);
  const stored: StoredAiOutput = {
    schema_version: CODING_SCHEMA_VERSION,
    prompt_version: CODING_PROMPT_VERSION,
    codebook_version: codebook.version,
    provider,
    model,
    coded_at: new Date().toISOString(),
    draft: guarded.draft,
    raw_text,
    guard_notes: guarded.notes,
  };

  const updated = await updateEvidence(item.evidence_id, {
    journey_moment: guarded.draft.journey_moment,
    codes: guarded.draft.codes,
    sentiment: guarded.draft.sentiment,
    booking_or_repeat_status: guarded.draft.booking_or_repeat_status,
    service_category: guarded.draft.service_category,
    city: guarded.draft.city,
    household_context: guarded.draft.household_context,
    discovery_channel: guarded.draft.discovery_channel,
    review_status: "ai_draft",
    ai_output: JSON.stringify(stored),
    codebook_version: codebook.version,
  });

  return {
    result: {
      evidence_id: item.evidence_id,
      ok: true,
      provider,
      model,
      guard_notes: guarded.notes,
      draft_codes: guarded.draft.codes,
    },
    item: updated ?? undefined,
  };
}

export async function runCodingBatch(options: {
  evidence_ids?: string[];
  limit?: number;
  force?: boolean;
}): Promise<CodingRunReport> {
  const { provider, model } = resolveProvider();
  const chunkSize = getCodingChunkSize();
  const force = Boolean(options.force);
  let items = await listEvidence();

  if (options.evidence_ids?.length) {
    const want = new Set(options.evidence_ids);
    items = items.filter((e) => want.has(e.evidence_id));
  } else {
    items = items.filter((e) => shouldSkip(e, force) === null);
  }

  // Prefer explicit limit from caller; otherwise use env chunk size
  const take =
    options.limit && options.limit > 0
      ? Math.min(options.limit, provider === "groq" ? 8 : 20)
      : chunkSize;
  items = items.slice(0, take);
  const slice = items;
  const results: CodingItemResult[] = [];

  if (provider === "groq" && slice.length > 1) {
    const toCode: EvidenceItem[] = [];
    for (const item of slice) {
      const skip = shouldSkip(item, force);
      if (skip) {
        results.push({
          evidence_id: item.evidence_id,
          ok: true,
          skipped: true,
          reason: skip,
        });
      } else {
        toCode.push(item);
      }
    }

    if (toCode.length > 0) {
      try {
        const batch = await codeWithLlmBatch(toCode, codebook);
        const got = new Map(batch.drafts.map((d) => [d.evidence_id, d]));
        for (const item of toCode) {
          const draft = got.get(item.evidence_id);
          if (!draft) {
            const { result } = await codeEvidenceItem(item, force);
            results.push(result);
            continue;
          }
          const { result } = await persistDraft(
            item,
            batch.provider,
            batch.model,
            draft,
            batch.raw_text,
          );
          results.push(result);
        }
      } catch {
        for (const item of toCode) {
          const { result } = await codeEvidenceItem(item, force);
          results.push(result);
        }
      }
    }
  } else {
    for (const item of slice) {
      const { result } = await codeEvidenceItem(item, force);
      results.push(result);
    }
  }

  const coded = results.filter((r) => r.ok && !r.skipped).length;
  const skipped = results.filter((r) => r.skipped).length;
  const failed = results.filter((r) => !r.ok).length;

  return {
    prompt_version: CODING_PROMPT_VERSION,
    schema_version: CODING_SCHEMA_VERSION,
    codebook_version: codebook.version,
    provider,
    model,
    railway_required: false,
    chunk_size: chunkSize,
    processed: results.length,
    coded,
    skipped,
    failed,
    results,
  };
}

export function getCodingStatus(items: EvidenceItem[]) {
  const counts: Record<string, number> = {};
  for (const item of items) {
    counts[item.review_status] = (counts[item.review_status] ?? 0) + 1;
  }
  const withAi = items.filter((e) => Boolean(e.ai_output)).length;
  const groqCoded = items.filter((e) => aiProviderOf(e) === "groq").length;
  const { provider, model } = resolveProvider();
  const groq = provider === "groq" ? getGroqLimits() : null;
  const pending = items.filter((e) => shouldSkip(e, false) === null).length;
  return {
    provider,
    model,
    prompt_version: CODING_PROMPT_VERSION,
    counts,
    with_ai_output: withAi,
    groq_coded: groqCoded,
    pending_to_code: pending,
    total: items.length,
    rate_limits: groq,
    chunk_size: getCodingChunkSize(),
    note:
      provider === "heuristic"
        ? "No LLM key set — using heuristic_v1. Add GROQ_API_KEY (preferred), ANTHROPIC_API_KEY, or OPENAI_API_KEY."
        : provider === "groq"
          ? `Groq ${model} — ${getCodingChunkSize()} reviews/call, paced to ${groq?.rpm} RPM / ${groq?.tpm} TPM / ${groq?.rpd} RPD.`
          : "LLM coding enabled (server-side only).",
    railway_trigger:
      "If batch timeouts persist, lower CODING_CHUNK_SIZE or move /api/coding/run to Railway.",
  };
}
