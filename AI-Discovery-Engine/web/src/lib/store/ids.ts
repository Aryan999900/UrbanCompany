export function formatEvidenceId(seq: number): string {
  return `EV-${String(seq).padStart(4, "0")}`;
}

export function parseEvidenceSeq(evidenceId: string): number | null {
  const match = /^EV-(\d+)$/.exec(evidenceId);
  if (!match) return null;
  return Number.parseInt(match[1], 10);
}

export function nextEvidenceId(existingIds: string[]): string {
  let max = 0;
  for (const id of existingIds) {
    const seq = parseEvidenceSeq(id);
    if (seq !== null && seq > max) max = seq;
  }
  return formatEvidenceId(max + 1);
}
