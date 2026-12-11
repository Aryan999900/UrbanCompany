/**
 * Pace coding batches against Groq gpt-oss-120b limits (30 RPM / 8K TPM / 1K RPD).
 * On TPD ceiling: wait until next UTC midnight (+buffer), then resume automatically.
 */
const BASE = process.env.CODING_BASE_URL || "http://localhost:3001";
const CHUNK = Number(process.env.CODING_CHUNK_SIZE || "8");
const MAX_BATCHES = Number(process.env.CODING_MAX_BATCHES || "5000");
const TPD_RESET_BUFFER_SEC = Number(process.env.CODING_TPD_BUFFER_SEC || "120");
/** Stop once this many reviews have been Groq-coded (corpus-wide). */
const STOP_AT = Number(process.env.CODING_STOP_AT || "1000");

/** Parse Groq "try again in 15m49.104s" / "40.608s" into seconds. */
function parseRetrySeconds(message) {
  const m = message.match(/try again in\s+(?:(\d+)m)?([\d.]+)s/i);
  if (!m) return null;
  const mins = m[1] ? Number(m[1]) : 0;
  const secs = Number(m[2]);
  if (!Number.isFinite(secs)) return null;
  return Math.ceil(mins * 60 + secs);
}

/** Seconds until next UTC midnight + buffer (Groq daily TPD reset). */
function secondsUntilUtcMidnightReset(bufferSec = TPD_RESET_BUFFER_SEC) {
  const now = Date.now();
  const next = new Date(now);
  next.setUTCHours(24, 0, 0, 0);
  return Math.max(60, Math.ceil((next.getTime() - now) / 1000) + bufferSec);
}

async function sleepSec(sec, label) {
  const until = new Date(Date.now() + sec * 1000).toISOString();
  console.log(
    JSON.stringify({
      event: "sleep",
      label,
      waitSec: sec,
      resume_at: until,
    }),
  );
  // Chunk long sleeps so the process stays responsive / logs heartbeat
  let left = sec;
  while (left > 0) {
    const slice = Math.min(left, 300);
    await new Promise((r) => setTimeout(r, slice * 1000));
    left -= slice;
    if (left > 0) {
      console.log(
        JSON.stringify({
          event: "sleep_heartbeat",
          label,
          remainingSec: left,
        }),
      );
    }
  }
}

async function status() {
  const res = await fetch(`${BASE}/api/coding/status`, {
    signal: AbortSignal.timeout(60_000),
  });
  return res.json();
}

async function runChunk(limit) {
  // Batched Groq calls can take 1–3 minutes under TPM pacing
  const res = await fetch(`${BASE}/api/coding/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ limit }),
    signal: AbortSignal.timeout(600_000),
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, data };
}

async function main() {
  const start = await status();
  console.log(
    JSON.stringify({
      event: "start",
      provider: start.provider,
      model: start.model,
      pending: start.pending_to_code,
      groq_coded: start.groq_coded,
      stop_at: STOP_AT,
      limits: start.rate_limits,
    }),
  );
  if (start.provider !== "groq") {
    console.error("Provider is not groq — aborting");
    process.exit(1);
  }
  if ((start.groq_coded || 0) >= STOP_AT) {
    console.log(
      JSON.stringify({
        event: "TARGET_REACHED",
        groq_coded: start.groq_coded,
        stop_at: STOP_AT,
        note: "Already at or above stop target — exiting.",
      }),
    );
    return;
  }

  let coded = 0;
  let failed = 0;
  let batches = 0;

  while (batches < MAX_BATCHES) {
    try {
      const live = await status();
      const groqNow = Number(live.groq_coded || 0);
      if (groqNow >= STOP_AT) {
        console.log(
          JSON.stringify({
            event: "TARGET_REACHED",
            groq_coded: groqNow,
            stop_at: STOP_AT,
          }),
        );
        break;
      }
      const remaining = Math.max(1, STOP_AT - groqNow);
      const limit = Math.min(CHUNK, remaining);

      const { ok, status: http, data } = await runChunk(limit);
      batches += 1;
      if (!ok) {
        console.log(JSON.stringify({ event: "http_error", http, data }));
        await new Promise((r) => setTimeout(r, 5000));
        continue;
      }
      coded += data.coded || 0;
      failed += data.failed || 0;
      console.log(
        JSON.stringify({
          event: "batch",
          batches,
          chunk: limit,
          coded_batch: data.coded,
          failed_batch: data.failed,
          skipped_batch: data.skipped,
          processed: data.processed,
          total_coded: coded,
          total_failed: failed,
          groq_coded: groqNow + (data.coded || 0),
          stop_at: STOP_AT,
          sample: (data.results || []).slice(0, 2),
        }),
      );

      if ((data.processed || 0) === 0) break;
      if ((data.coded || 0) + (data.failed || 0) === 0) break;
      if (groqNow + (data.coded || 0) >= STOP_AT) {
        console.log(
          JSON.stringify({
            event: "TARGET_REACHED",
            groq_coded: groqNow + (data.coded || 0),
            stop_at: STOP_AT,
          }),
        );
        break;
      }

      const rateHit = (data.results || []).find(
        (r) =>
          !r.ok &&
          typeof r.reason === "string" &&
          /rate_limit|429|TPD|tokens per day/i.test(r.reason),
      );
      if (rateHit) {
        const msg = String(rateHit.reason || "");
        const waitSec = parseRetrySeconds(msg) ?? 60;
        const usedMatch = msg.match(/Used\s+(\d+)/i);
        const limitMatch = msg.match(/Limit\s+(\d+)/i);
        const used = usedMatch ? Number(usedMatch[1]) : null;
        const limit = limitMatch ? Number(limitMatch[1]) : null;
        const isTpd = /tokens per day|TPD/i.test(msg);
        const isTpm = /tokens per minute|TPM/i.test(msg);
        console.log(
          JSON.stringify({
            event: "rate_limited_wait",
            kind: isTpd ? "TPD" : isTpm ? "TPM" : "other",
            waitSec,
            used,
            limit,
            msg: msg.slice(0, 220),
          }),
        );
        const remaining =
          used != null && limit != null ? limit - used : null;
        // Drain TPD fully: honor Groq's retry-after while any headroom / short wait remains.
        // Only sleep to UTC midnight when effectively exhausted (tiny remaining + long wait).
        if (isTpd) {
          const shortRetry = waitSec <= 15 * 60;
          const canStillDrain =
            shortRetry && (remaining == null || remaining >= 200);
          if (canStillDrain) {
            console.log(
              JSON.stringify({
                event: "tpd_drain_wait",
                waitSec,
                used,
                limit,
                remaining,
                note: "Waiting Groq retry — will keep consuming until TPD is fully exhausted.",
              }),
            );
            await sleepSec(waitSec + 2, "tpd_drain");
            continue;
          }
          const resetWait = Math.max(
            waitSec + 2,
            secondsUntilUtcMidnightReset(),
          );
          console.log(
            JSON.stringify({
              event: "CEILING_HIT",
              kind: "TPD",
              used,
              limit,
              remaining,
              waitSec: resetWait,
              note: "TPD fully exhausted — sleeping until UTC midnight reset, then resuming.",
            }),
          );
          await sleepSec(resetWait, "tpd_utc_midnight");
          continue;
        }
        await sleepSec(waitSec + 2, isTpm ? "tpm" : "rate_limit");
        continue;
      }
    } catch (err) {
      console.log(
        JSON.stringify({
          event: "chunk_error",
          message: String(err).slice(0, 200),
        }),
      );
      // Server coding chunks can take 1–4 min; avoid overlapping writes
      await new Promise((r) => setTimeout(r, 30_000));
    }
  }

  const end = await status();
  console.log(
    JSON.stringify({
      event: "done",
      batches,
      total_coded: coded,
      total_failed: failed,
      pending_left: end.pending_to_code,
      groq_coded: end.groq_coded,
      stop_at: STOP_AT,
      with_ai_output: end.with_ai_output,
    }),
  );
}

main().catch((e) => {
  console.error(e);
  // Soft-retry forever-ish via process manager; exit non-zero for visibility
  process.exit(1);
});

