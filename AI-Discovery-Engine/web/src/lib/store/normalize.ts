/** Fill blanks with unknown — never invent real values. */
export function unknownIfBlank(value: unknown, fallback = "unknown"): string {
  if (value === null || value === undefined) return fallback;
  const trimmed = String(value).trim();
  return trimmed.length === 0 ? fallback : trimmed;
}

export function normalizeExcerpt(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .trim();
}

export function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}
