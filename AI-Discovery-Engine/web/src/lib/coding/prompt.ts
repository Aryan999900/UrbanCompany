import type { Codebook, EvidenceItem } from "@/lib/types";
import {
  CODING_JSON_SCHEMA_HINT,
  CODING_PROMPT_VERSION,
} from "@/lib/coding/schema";

function codeListFull(codebook: Codebook): string {
  return codebook.dimensions
    .map((dim) => {
      const codes = dim.codes
        .map(
          (c) =>
            `- ${c.code}: ${c.definition} | do_not_infer: ${c.do_not_infer}`,
        )
        .join("\n");
      return `### ${dim.label} (${dim.id})\n${codes}`;
    })
    .join("\n\n");
}

/** Compact codebook for Groq TPM — short labels only. */
function codeListCompact(codebook: Codebook): string {
  return codebook.dimensions
    .map((dim) => {
      const codes = dim.codes.map((c) => c.code).join(", ");
      return `${dim.id}: ${codes}`;
    })
    .join("\n");
}

export function buildSystemPrompt(codebook: Codebook): string {
  return `You are a research coding assistant for an Urban Company (India home services) discovery engine.

Prompt version: ${CODING_PROMPT_VERSION}
Codebook version: ${codebook.version}

Mission: propose structured labels for public evidence excerpt(s). Your output is an unreviewed DRAFT only.

Hard rules:
1. Return ONLY valid JSON matching the schema. No markdown fences.
2. Every claim must be grounded in the excerpt. Link by repeating evidence_id exactly.
3. Separate observed_statement (what the text says) from interpretation (cautious inference).
4. NEVER invent city, household type, discovery channel, UC customer identity, booking completion, or 90-day repeat timing.
5. If not explicitly supported, use "unknown" / not_stated / empty codes as appropriate.
6. NEVER infer booking_or_repeat_status from sentiment alone.
7. Sentiment is descriptive only — never an opportunity finding by itself.
8. Company disclosure excerpts are business context, not customer voice — keep codes minimal and journey_moment=other unless clearly otherwise.
9. Prefer unknown over confident guessing. List refused inferences.
10. Only use codebook codes listed below (plus journey_moment enum values).
11. When coding multiple items, return one object per evidence_id — never merge excerpts.

Codebook:
${codeListFull(codebook)}

Single-item JSON schema:
${CODING_JSON_SCHEMA_HINT}

Multi-item JSON schema:
{ "items": [ <single-item schema>, ... ] }`;
}

/**
 * Shorter system prompt so ~3 Groq calls/min fit under 8K TPM.
 */
export function buildCompactSystemPrompt(codebook: Codebook): string {
  return `UC India home-services coding draft. ${CODING_PROMPT_VERSION} / ${codebook.version}.
Return JSON only. Ground every field in the excerpt. Prefer unknown. Never invent city/booking/repeat.
observed_statement=what text says; interpretation=cautious inference.
codes=only from list. journey_moment enum as in schema.

Codes:
${codeListCompact(codebook)}

Schema:
${CODING_JSON_SCHEMA_HINT}
Multi: { "items": [ schema, ... ] }`;
}

function formatItemBlock(item: EvidenceItem): string {
  return `evidence_id: ${item.evidence_id}
source_id: ${item.source_id}
source_locator: ${item.source_locator}
existing_service_category: ${item.service_category}
existing_city: ${item.city}
existing_household_context: ${item.household_context}
existing_discovery_channel: ${item.discovery_channel}
existing_booking_or_repeat_status: ${item.booking_or_repeat_status}
existing_journey_moment: ${item.journey_moment}
excerpt_is_translation_or_paraphrase: ${item.excerpt_is_translation_or_paraphrase}
content_excerpt:
"""
${item.content_excerpt}
"""`;
}

export function buildUserPrompt(item: EvidenceItem): string {
  return `Code this evidence item.

${formatItemBlock(item)}

Return JSON only. evidence_id in the JSON MUST equal ${item.evidence_id}.`;
}

/** Pack several reviews into one LLM call (shared system/codebook cost). */
export function buildBatchUserPrompt(items: EvidenceItem[]): string {
  const blocks = items
    .map((item, i) => `--- ITEM ${i + 1} ---\n${formatItemBlock(item)}`)
    .join("\n\n");
  const ids = items.map((i) => i.evidence_id).join(", ");
  return `Code these ${items.length} evidence items independently.

${blocks}

Return JSON only as:
{ "items": [ ...one object per evidence_id... ] }

You MUST return exactly ${items.length} objects covering: ${ids}.`;
}

export { CODING_PROMPT_VERSION };
