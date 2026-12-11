import type { Codebook, EvidenceItem } from "@/lib/types";
import { heuristicCode } from "@/lib/coding/heuristic";
import {
  buildBatchUserPrompt,
  buildCompactSystemPrompt,
  buildSystemPrompt,
  buildUserPrompt,
} from "@/lib/coding/prompt";
import {
  awaitGroqSlot,
  estimateTokens,
  recordActualTokens,
} from "@/lib/coding/rate-limit";
import {
  parseCodingDraft,
  type CodingDraft,
} from "@/lib/coding/schema";

export type LlmProvider = "groq" | "openai" | "anthropic" | "heuristic";

export type LlmResult = {
  provider: LlmProvider;
  model: string;
  draft: CodingDraft;
  raw_text: string;
};

export type LlmBatchResult = {
  provider: LlmProvider;
  model: string;
  drafts: CodingDraft[];
  raw_text: string;
  missing_ids: string[];
};

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Model did not return JSON");
  }
}

export function resolveProvider(): {
  provider: LlmProvider;
  model: string;
} {
  if (process.env.GROQ_API_KEY) {
    return {
      provider: "groq",
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
    };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return {
      provider: "anthropic",
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-20250514",
    };
  }
  if (process.env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
    };
  }
  return { provider: "heuristic", model: "heuristic_v1" };
}

async function callOpenAiCompatible(
  url: string,
  apiKey: string,
  system: string,
  user: string,
  model: string,
  label: string,
  opts?: {
    jsonMode?: boolean;
    maxTokens?: number;
    reasoningEffort?: "low" | "medium" | "high";
  },
): Promise<{ text: string; totalTokens: number | null }> {
  const jsonMode = opts?.jsonMode !== false;
  const maxTokens = opts?.maxTokens ?? (label === "Groq" ? 2500 : 1200);
  const body: Record<string, unknown> = {
    model,
    temperature: 0,
    max_completion_tokens: maxTokens,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };
  if (opts?.reasoningEffort) {
    body.reasoning_effort = opts.reasoningEffort;
  }
  if (jsonMode) {
    body.response_format = { type: "json_object" };
  }
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`${label} error ${res.status}: ${err.slice(0, 500)}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
    usage?: {
      total_tokens?: number;
      prompt_tokens?: number;
      completion_tokens?: number;
    };
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  const totalTokens =
    data.usage?.total_tokens ??
    (data.usage?.prompt_tokens != null && data.usage?.completion_tokens != null
      ? data.usage.prompt_tokens + data.usage.completion_tokens
      : null);
  return { text, totalTokens };
}

async function callAnthropic(
  system: string,
  user: string,
  model: string,
): Promise<string> {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": process.env.ANTHROPIC_API_KEY || "",
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1200,
      temperature: 0,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Anthropic error ${res.status}: ${err.slice(0, 300)}`);
  }
  const data = (await res.json()) as {
    content?: { type: string; text?: string }[];
  };
  return data.content?.find((c) => c.type === "text")?.text ?? "";
}

export async function codeWithLlm(
  item: EvidenceItem,
  codebook: Codebook,
): Promise<LlmResult> {
  const { provider, model } = resolveProvider();
  if (provider === "heuristic") {
    const draft = heuristicCode(item);
    return {
      provider,
      model,
      draft,
      raw_text: JSON.stringify(draft),
    };
  }

  const system =
    provider === "groq"
      ? buildCompactSystemPrompt(codebook)
      : buildSystemPrompt(codebook);
  const user = buildUserPrompt(item);

  let raw = "";
  if (provider === "groq") {
    // low reasoning keeps ~3 calls/min under 8K TPM (medium blew past ~3.8k tokens/call)
    const maxTokens = 1200;
    const estimated = estimateTokens(system, user) + 1400;
    await awaitGroqSlot(estimated);
    let result;
    try {
      result = await callOpenAiCompatible(
        "https://api.groq.com/openai/v1/chat/completions",
        process.env.GROQ_API_KEY || "",
        system,
        user,
        model,
        "Groq",
        { jsonMode: true, maxTokens, reasoningEffort: "low" },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      // Retry without hard JSON mode if generation truncated / validate failed
      if (/json_validate_failed|Failed to generate JSON|400/i.test(msg)) {
        await awaitGroqSlot(estimated);
        result = await callOpenAiCompatible(
          "https://api.groq.com/openai/v1/chat/completions",
          process.env.GROQ_API_KEY || "",
          system,
          user,
          model,
          "Groq",
          { jsonMode: false, maxTokens, reasoningEffort: "low" },
        );
      } else {
        throw err;
      }
    }
    raw = result.text;
    if (result.totalTokens != null) {
      recordActualTokens(result.totalTokens, estimated);
    }
  } else if (provider === "anthropic") {
    raw = await callAnthropic(system, user, model);
  } else {
    const result = await callOpenAiCompatible(
      "https://api.openai.com/v1/chat/completions",
      process.env.OPENAI_API_KEY || "",
      system,
      user,
      model,
      "OpenAI",
    );
    raw = result.text;
  }

  const parsed = parseCodingDraft(extractJsonObject(raw));
  if (!parsed) {
    throw new Error("Failed to parse coding draft JSON");
  }
  return { provider, model, draft: parsed, raw_text: raw };
}

function parseBatchDrafts(
  raw: string,
  expectedIds: string[],
): { drafts: CodingDraft[]; missing_ids: string[] } {
  const parsed = extractJsonObject(raw) as
    | { items?: unknown[] }
    | unknown[];
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray((parsed as { items?: unknown[] }).items)
      ? (parsed as { items: unknown[] }).items
      : [parsed];

  const byId = new Map<string, CodingDraft>();
  for (const entry of list) {
    const draft = parseCodingDraft(entry);
    if (draft) byId.set(draft.evidence_id, draft);
  }

  const drafts: CodingDraft[] = [];
  const missing_ids: string[] = [];
  for (const id of expectedIds) {
    const d = byId.get(id);
    if (d) drafts.push(d);
    else missing_ids.push(id);
  }
  return { drafts, missing_ids };
}

/**
 * Code several reviews in one Groq call (cheaper on TPD/TPM — codebook once).
 * ~6 short reviews/call fits under 8K TPM with compact prompt + low reasoning.
 */
export async function codeWithLlmBatch(
  items: EvidenceItem[],
  codebook: Codebook,
): Promise<LlmBatchResult> {
  if (items.length === 0) {
    return {
      provider: "heuristic",
      model: "heuristic_v1",
      drafts: [],
      raw_text: "",
      missing_ids: [],
    };
  }
  if (items.length === 1) {
    const one = await codeWithLlm(items[0], codebook);
    return {
      provider: one.provider,
      model: one.model,
      drafts: [one.draft],
      raw_text: one.raw_text,
      missing_ids: [],
    };
  }

  const { provider, model } = resolveProvider();
  if (provider !== "groq") {
    // Non-Groq: fall back to sequential single calls
    const drafts: CodingDraft[] = [];
    const parts: string[] = [];
    for (const item of items) {
      const one = await codeWithLlm(item, codebook);
      drafts.push(one.draft);
      parts.push(one.raw_text);
    }
    return {
      provider,
      model,
      drafts,
      raw_text: parts.join("\n"),
      missing_ids: [],
    };
  }

  const system = buildCompactSystemPrompt(codebook);
  const user = buildBatchUserPrompt(items);
  // Room for low-reasoning + N JSON objects; keep total estimate ≤ ~7.5k for 8K TPM
  const completionBudget = Math.min(4500, 650 * items.length + 400);
  const estimated = Math.min(
    7500,
    estimateTokens(system, user) + completionBudget,
  );
  await awaitGroqSlot(estimated);

  let result;
  try {
    result = await callOpenAiCompatible(
      "https://api.groq.com/openai/v1/chat/completions",
      process.env.GROQ_API_KEY || "",
      system,
      user,
      model,
      "Groq",
      {
        jsonMode: true,
        maxTokens: completionBudget,
        reasoningEffort: "low",
      },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/json_validate_failed|Failed to generate JSON|400/i.test(msg)) {
      await awaitGroqSlot(estimated);
      result = await callOpenAiCompatible(
        "https://api.groq.com/openai/v1/chat/completions",
        process.env.GROQ_API_KEY || "",
        system,
        user,
        model,
        "Groq",
        {
          jsonMode: false,
          maxTokens: completionBudget,
          reasoningEffort: "low",
        },
      );
    } else {
      throw err;
    }
  }

  if (result.totalTokens != null) {
    recordActualTokens(result.totalTokens, estimated);
  }

  const expectedIds = items.map((i) => i.evidence_id);
  const { drafts, missing_ids } = parseBatchDrafts(result.text, expectedIds);
  return {
    provider,
    model,
    drafts,
    raw_text: result.text,
    missing_ids,
  };
}
