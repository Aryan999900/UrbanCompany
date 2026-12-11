/**
 * Rolling-window limiter for Groq free-tier style caps.
 * Defaults match openai/gpt-oss-120b: 30 RPM / 8K TPM / 1K RPD.
 */

type Bucket = {
  stamps: number[];
  tokens: { at: number; n: number }[];
  dayCount: number;
  dayTokens: number;
  dayKey: string;
};

const g = globalThis as unknown as { __groqLimiter?: Bucket };

function bucket(): Bucket {
  if (!g.__groqLimiter) {
    g.__groqLimiter = {
      stamps: [],
      tokens: [],
      dayCount: 0,
      dayTokens: 0,
      dayKey: "",
    };
  }
  return g.__groqLimiter;
}

function dayKey(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

export function getGroqLimits() {
  return {
    rpm: Number(process.env.GROQ_RPM || "30"),
    tpm: Number(process.env.GROQ_TPM || "8000"),
    rpd: Number(process.env.GROQ_RPD || "1000"),
    /** Tokens per day — binding free-tier cap for gpt-oss-120b */
    tpd: Number(process.env.GROQ_TPD || "200000"),
  };
}

/** Rough token estimate — chars/4 is enough for pacing. */
export function estimateTokens(...parts: string[]): number {
  const chars = parts.reduce((n, p) => n + (p?.length || 0), 0);
  return Math.max(1, Math.ceil(chars / 4));
}

function prune(b: Bucket, now: number) {
  const windowMs = 60_000;
  b.stamps = b.stamps.filter((t) => now - t < windowMs);
  b.tokens = b.tokens.filter((t) => now - t.at < windowMs);
  const key = dayKey(now);
  if (b.dayKey !== key) {
    b.dayKey = key;
    b.dayCount = 0;
    b.dayTokens = 0;
  }
}

export function tokensUsedInWindow(): number {
  const b = bucket();
  prune(b, Date.now());
  return b.tokens.reduce((s, t) => s + t.n, 0);
}

/**
 * Wait until a request of `tokenEstimate` fits under RPM/TPM/RPD.
 */
export async function awaitGroqSlot(tokenEstimate: number): Promise<void> {
  const limits = getGroqLimits();
  const b = bucket();

  for (;;) {
    const now = Date.now();
    prune(b, now);

    if (b.dayCount >= limits.rpd) {
      throw new Error(
        `Groq RPD limit reached (${limits.rpd}/day). Resume tomorrow or raise GROQ_RPD.`,
      );
    }
    if (b.dayTokens + tokenEstimate > limits.tpd) {
      throw new Error(
        `Groq TPD limit reached (~${limits.tpd} tokens/day). Resume tomorrow or upgrade tier.`,
      );
    }

    const rpmOk = b.stamps.length < limits.rpm;
    const tpmUsed = b.tokens.reduce((s, t) => s + t.n, 0);
    const tpmOk = tpmUsed + tokenEstimate <= limits.tpm;

    if (rpmOk && tpmOk) {
      b.stamps.push(now);
      b.tokens.push({ at: now, n: tokenEstimate });
      b.dayCount += 1;
      b.dayTokens += tokenEstimate;
      return;
    }

    const oldestReq = b.stamps[0] ?? now;
    const oldestTok = b.tokens[0]?.at ?? now;
    const waitMs = Math.max(
      250,
      Math.min(
        60_000,
        Math.max(oldestReq, oldestTok) + 60_000 - now + 50,
      ),
    );
    await new Promise((r) => setTimeout(r, waitMs));
  }
}

export function recordActualTokens(actual: number, estimated: number) {
  const b = bucket();
  const last = b.tokens[b.tokens.length - 1];
  if (!last) return;
  const prev = last.n;
  last.n = Math.max(actual, 1);
  b.dayTokens += last.n - prev;
  void estimated;
}

/** Parse Groq 429 retry-after style delay from error text. */
export function parseRetrySeconds(message: string): number | null {
  const m = message.match(/try again in\s+([\d.]+)s/i);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? Math.ceil(n) : null;
}
