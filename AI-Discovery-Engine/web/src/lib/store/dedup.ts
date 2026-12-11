import type { EvidenceItem } from "@/lib/types";
import { normalizeExcerpt } from "@/lib/store/normalize";

export type DedupMatch = {
  evidence_id: string;
  kind: "exact" | "near";
  score: number;
};

function tokenSet(text: string): Set<string> {
  return new Set(normalizeExcerpt(text).split(" ").filter(Boolean));
}

/** Dice coefficient on token sets — lightweight near-duplicate signal. */
export function similarity(a: string, b: string): number {
  const aSet = tokenSet(a);
  const bSet = tokenSet(b);
  if (aSet.size === 0 && bSet.size === 0) return 1;
  if (aSet.size === 0 || bSet.size === 0) return 0;
  let overlap = 0;
  for (const t of aSet) {
    if (bSet.has(t)) overlap += 1;
  }
  return (2 * overlap) / (aSet.size + bSet.size);
}

export function findDuplicates(
  excerpt: string,
  locator: string,
  existing: EvidenceItem[],
  nearThreshold = 0.92,
): DedupMatch[] {
  const norm = normalizeExcerpt(excerpt);
  const locatorNorm = locator.trim().toLowerCase();
  const matches: DedupMatch[] = [];

  for (const item of existing) {
    if (item.review_status === "excluded") continue;

    const sameLocator =
      locatorNorm.length > 0 &&
      item.source_locator.trim().toLowerCase() === locatorNorm;
    const exactText = normalizeExcerpt(item.content_excerpt) === norm;

    if (exactText || (sameLocator && exactText)) {
      matches.push({
        evidence_id: item.evidence_id,
        kind: "exact",
        score: 1,
      });
      continue;
    }

    if (sameLocator && norm.length > 40) {
      const score = similarity(excerpt, item.content_excerpt);
      if (score >= nearThreshold) {
        matches.push({
          evidence_id: item.evidence_id,
          kind: "near",
          score,
        });
      }
      continue;
    }

    const score = similarity(excerpt, item.content_excerpt);
    if (score >= nearThreshold && norm.length > 40) {
      matches.push({
        evidence_id: item.evidence_id,
        kind: "near",
        score,
      });
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}
