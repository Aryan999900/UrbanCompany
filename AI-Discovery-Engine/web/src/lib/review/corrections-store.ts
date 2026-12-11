import { promises as fs } from "fs";
import path from "path";
import seedCorrections from "@/data/corrections.json";
import type { CorrectionRecord } from "@/lib/review/types";
import { getStoreDir } from "@/lib/store/paths";

function getCorrectionsPath(): string {
  return path.join(getStoreDir(), "corrections.json");
}

async function ensure(): Promise<void> {
  await fs.mkdir(getStoreDir(), { recursive: true });
  try {
    await fs.access(getCorrectionsPath());
  } catch {
    await fs.writeFile(
      getCorrectionsPath(),
      JSON.stringify(seedCorrections, null, 2),
      "utf8",
    );
  }
}

export async function listCorrections(): Promise<CorrectionRecord[]> {
  await ensure();
  const raw = await fs.readFile(getCorrectionsPath(), "utf8");
  return JSON.parse(raw) as CorrectionRecord[];
}

export async function appendCorrection(
  record: CorrectionRecord,
): Promise<CorrectionRecord> {
  const all = await listCorrections();
  const next = [...all.filter((c) => c.evidence_id !== record.evidence_id), record];
  await fs.writeFile(getCorrectionsPath(), JSON.stringify(next, null, 2), "utf8");
  return record;
}

export async function replaceCorrections(
  records: CorrectionRecord[],
): Promise<void> {
  await ensure();
  await fs.writeFile(
    getCorrectionsPath(),
    JSON.stringify(records, null, 2),
    "utf8",
  );
}
