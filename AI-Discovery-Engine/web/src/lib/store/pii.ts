const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_RE =
  /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,6}\b/g;
const HANDLE_RE = /(^|\s)@[A-Za-z0-9_]{2,}/g;

export type PiiRedactionResult = {
  text: string;
  redacted: boolean;
  notes: string[];
};

export function redactPii(excerpt: string): PiiRedactionResult {
  const notes: string[] = [];
  let text = excerpt;
  let redacted = false;

  if (EMAIL_RE.test(text)) {
    text = text.replace(EMAIL_RE, "[REDACTED_EMAIL]");
    notes.push("email");
    redacted = true;
  }
  EMAIL_RE.lastIndex = 0;

  // Avoid redacting short numbers that are ratings (e.g. "4.5") — require longer digit runs
  const phoneMatches = text.match(PHONE_RE) ?? [];
  for (const match of phoneMatches) {
    const digits = match.replace(/\D/g, "");
    if (digits.length >= 10) {
      text = text.replace(match, "[REDACTED_PHONE]");
      if (!notes.includes("phone")) notes.push("phone");
      redacted = true;
    }
  }

  if (HANDLE_RE.test(text)) {
    text = text.replace(HANDLE_RE, "$1[REDACTED_HANDLE]");
    notes.push("handle");
    redacted = true;
  }
  HANDLE_RE.lastIndex = 0;

  return { text, redacted, notes };
}
