import { promises as fs } from "fs";
import path from "path";
import seedSources from "@/data/source-register.json";
import seedEvidence from "@/data/evidence.json";
import type { EvidenceItem, SourceRegisterEntry } from "@/lib/types";
import {
  getEvidencePath,
  getMetaPath,
  getSourcesPath,
  getStoreDir,
} from "@/lib/store/paths";
import { prepareEvidenceItem, type EvidenceInput } from "@/lib/store/evidence-input";
import { isExcludedSourcePermission } from "@/lib/store/gates";

type StoreMeta = {
  initialized_at: string;
  store_mode: "file";
  note: string;
};

async function ensureStore(): Promise<void> {
  const dir = getStoreDir();
  await fs.mkdir(dir, { recursive: true });

  const sourcesPath = getSourcesPath();
  const evidencePath = getEvidencePath();
  const metaPath = getMetaPath();

  try {
    await fs.access(sourcesPath);
  } catch {
    await fs.writeFile(
      sourcesPath,
      JSON.stringify(seedSources, null, 2),
      "utf8",
    );
  }

  try {
    await fs.access(evidencePath);
  } catch {
    await fs.writeFile(
      evidencePath,
      JSON.stringify(seedEvidence, null, 2),
      "utf8",
    );
  }

  let createdMeta = false;
  try {
    await fs.access(metaPath);
  } catch {
    createdMeta = true;
    const meta: StoreMeta = {
      initialized_at: new Date().toISOString(),
      store_mode: "file",
      note: process.env.VERCEL
        ? "Ephemeral /tmp store on Vercel — use Postgres when persistence is required."
        : "Local file store under data/store.",
    };
    await fs.writeFile(metaPath, JSON.stringify(meta, null, 2), "utf8");
  }

  if (createdMeta) {
    const sources = JSON.parse(
      await fs.readFile(sourcesPath, "utf8"),
    ) as SourceRegisterEntry[];
    const evidence = JSON.parse(
      await fs.readFile(evidencePath, "utf8"),
    ) as EvidenceItem[];
    await fs.writeFile(
      sourcesPath,
      JSON.stringify(recomputeSourceFunnels(sources, evidence), null, 2),
      "utf8",
    );
  }
}

function recomputeSourceFunnels(
  sources: SourceRegisterEntry[],
  evidence: EvidenceItem[],
): SourceRegisterEntry[] {
  return sources.map((source) => {
    const items = evidence.filter((e) => e.source_id === source.source_id);
    const included = items.filter((e) => e.review_status !== "excluded").length;
    const excluded = items.filter((e) => e.review_status === "excluded").length;
    return {
      ...source,
      found: Math.max(source.found, items.length),
      screened: Math.max(source.screened, items.length),
      included,
      excluded,
    };
  });
}

/** Serialize all store mutations — concurrent coding retries were corrupting evidence.json. */
let storeChain: Promise<unknown> = Promise.resolve();

function withStoreLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = storeChain.then(fn, fn);
  storeChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function readJson<T>(filePath: string): Promise<T> {
  await ensureStore();
  const raw = await fs.readFile(filePath, "utf8");
  return JSON.parse(raw) as T;
}

async function writeJson(filePath: string, data: unknown): Promise<void> {
  await ensureStore();
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  const payload = JSON.stringify(data, null, 2);
  await fs.writeFile(tmp, payload, "utf8");
  await fs.rename(tmp, filePath);
}

export async function listSources(): Promise<SourceRegisterEntry[]> {
  return readJson<SourceRegisterEntry[]>(getSourcesPath());
}

export async function upsertSource(
  entry: SourceRegisterEntry,
): Promise<SourceRegisterEntry> {
  const sources = await listSources();
  const idx = sources.findIndex((s) => s.source_id === entry.source_id);
  if (idx >= 0) {
    sources[idx] = { ...sources[idx], ...entry };
  } else {
    sources.push(entry);
  }
  await writeJson(getSourcesPath(), sources);
  return entry;
}

export async function listEvidence(): Promise<EvidenceItem[]> {
  return readJson<EvidenceItem[]>(getEvidencePath());
}

export async function getEvidenceById(
  id: string,
): Promise<EvidenceItem | null> {
  const items = await listEvidence();
  return items.find((e) => e.evidence_id === id) ?? null;
}

export async function updateEvidence(
  id: string,
  patch: Partial<EvidenceItem>,
): Promise<EvidenceItem | null> {
  return withStoreLock(async () => {
    const items = await listEvidence();
    const idx = items.findIndex((e) => e.evidence_id === id);
    if (idx < 0) return null;

    const next = { ...items[idx], ...patch, evidence_id: id };
    items[idx] = next;
    const sources = recomputeSourceFunnels(await listSources(), items);
    await writeJson(getEvidencePath(), items);
    await writeJson(getSourcesPath(), sources);
    return next;
  });
}

export type ImportReportItem = {
  ok: boolean;
  evidence_id?: string;
  warnings?: string[];
  code?: string;
  message?: string;
  input_index: number;
};

export async function importEvidenceBatch(
  inputs: EvidenceInput[],
): Promise<{ results: ImportReportItem[]; accepted: EvidenceItem[] }> {
  const sources = await listSources();
  const sourceById = new Map(sources.map((s) => [s.source_id, s]));
  let evidence = await listEvidence();
  const results: ImportReportItem[] = [];
  const accepted: EvidenceItem[] = [];

  for (let i = 0; i < inputs.length; i += 1) {
    const input = inputs[i];
    const source = sourceById.get(String(input.source_id ?? ""));
    if (!source) {
      results.push({
        ok: false,
        input_index: i,
        code: "EX-UNKNOWN-SOURCE",
        message: `Unknown source_id: ${input.source_id}`,
      });
      continue;
    }
    if (isExcludedSourcePermission(source.permission_check)) {
      results.push({
        ok: false,
        input_index: i,
        code: "EX-SOURCE-EXCLUDED",
        message: `Source ${source.source_id} is marked exclude.`,
      });
      continue;
    }

    const prepared = prepareEvidenceItem(input, evidence);
    if (!prepared.ok) {
      results.push({
        ok: false,
        input_index: i,
        code: prepared.code,
        message: prepared.message,
      });
      continue;
    }

    evidence = [...evidence, prepared.item];
    accepted.push(prepared.item);
    results.push({
      ok: true,
      input_index: i,
      evidence_id: prepared.item.evidence_id,
      warnings: prepared.warnings,
    });
  }

  if (accepted.length > 0) {
    const nextSources = recomputeSourceFunnels(sources, evidence);
    await writeJson(getEvidencePath(), evidence);
    await writeJson(getSourcesPath(), nextSources);
  }

  return { results, accepted };
}

export async function getStoreStatus(): Promise<{
  mode: string;
  dir: string;
  sources: number;
  evidence: number;
  by_source: Record<string, number>;
  databaseUrlConfigured: boolean;
  railwayRequired: boolean;
}> {
  await ensureStore();
  const sources = await listSources();
  const evidence = await listEvidence();
  const by_source: Record<string, number> = {};
  for (const item of evidence) {
    by_source[item.source_id] = (by_source[item.source_id] || 0) + 1;
  }
  return {
    mode: "file",
    dir: getStoreDir(),
    sources: sources.length,
    evidence: evidence.length,
    by_source,
    databaseUrlConfigured: Boolean(process.env.DATABASE_URL),
    railwayRequired: false,
  };
}

export async function resetStoreFromSeed(): Promise<void> {
  const dir = getStoreDir();
  await fs.mkdir(dir, { recursive: true });
  const sources = recomputeSourceFunnels(
    seedSources as SourceRegisterEntry[],
    seedEvidence as EvidenceItem[],
  );
  await fs.writeFile(getSourcesPath(), JSON.stringify(sources, null, 2), "utf8");
  await fs.writeFile(
    getEvidencePath(),
    JSON.stringify(seedEvidence, null, 2),
    "utf8",
  );
  await fs.writeFile(
    getMetaPath(),
    JSON.stringify(
      {
        initialized_at: new Date().toISOString(),
        store_mode: "file",
        note: "Reset from seed",
      },
      null,
      2,
    ),
    "utf8",
  );
  // Refresh corrections seed via dynamic import to avoid circular deps at module load
  const { replaceCorrections } = await import("@/lib/review/corrections-store");
  const seedCorrections = (
    await import("@/data/corrections.json")
  ).default as import("@/lib/review/types").CorrectionRecord[];
  await replaceCorrections(seedCorrections);
}

export function storeGitignoreHint(): string {
  return path.join("data", "store");
}
