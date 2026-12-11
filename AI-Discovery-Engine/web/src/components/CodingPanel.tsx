"use client";

import { useState } from "react";

type StatusResponse = {
  provider: string;
  model: string;
  prompt_version: string;
  counts: Record<string, number>;
  with_ai_output: number;
  pending_to_code?: number;
  total: number;
  note: string;
  railway_trigger: string;
  rate_limits?: { rpm: number; tpm: number; rpd: number } | null;
  chunk_size?: number;
};

type RunReport = {
  provider: string;
  model: string;
  processed: number;
  coded: number;
  skipped: number;
  failed: number;
  chunk_size: number;
  results: Array<{
    evidence_id: string;
    ok: boolean;
    skipped?: boolean;
    reason?: string;
    draft_codes?: string[];
    guard_notes?: string[];
  }>;
};

export function CodingPanel({ initialStatus }: { initialStatus: StatusResponse }) {
  const [status, setStatus] = useState(initialStatus);
  const [report, setReport] = useState<RunReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState(initialStatus.chunk_size ?? 2);
  const [force, setForce] = useState(false);

  async function refreshStatus() {
    const res = await fetch("/api/coding/status");
    const data = (await res.json()) as StatusResponse;
    setStatus(data);
  }

  async function runChunk() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/coding/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit, force }),
      });
      const data = (await res.json()) as RunReport;
      if (!res.ok) {
        setError("Coding run failed");
      }
      setReport(data);
      await refreshStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  async function runAllChunks() {
    setBusy(true);
    setError(null);
    try {
      let guard = 0;
      let last: RunReport | null = null;
      const chunk = Math.min(limit || 2, 5);
      // Groq TPM 8K ≈ 2–3 reviews/min; loop with pause so the UI stays responsive
      while (guard < 500) {
        const res = await fetch("/api/coding/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ limit: chunk, force }),
        });
        const data = (await res.json()) as RunReport & { error?: string };
        if (!res.ok) {
          setError(data.error || "Coding run failed");
          break;
        }
        last = data;
        setReport(data);
        if (data.processed === 0 || data.coded + data.failed === 0) break;
        guard += 1;
        await refreshStatus();
        // Brief pause between HTTP chunks; per-item TPM wait happens server-side
        await new Promise((r) => setTimeout(r, 500));
      }
      setReport(last);
      await refreshStatus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Coding status</h2>
        <p className="mt-2 text-sm text-zinc-600">{status.note}</p>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs uppercase text-zinc-500">Provider</dt>
            <dd className="font-medium">
              {status.provider} · {status.model}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-zinc-500">Prompt</dt>
            <dd className="font-medium">{status.prompt_version}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-zinc-500">With AI output</dt>
            <dd className="font-medium">
              {status.with_ai_output}/{status.total}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-zinc-500">ai_draft</dt>
            <dd className="font-medium">{status.counts.ai_draft ?? 0}</dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {Object.entries(status.counts).map(([k, v]) => (
            <span
              key={k}
              className="rounded bg-zinc-100 px-2 py-1 text-zinc-700"
            >
              {k}: {v}
            </span>
          ))}
        </div>
        <p className="mt-4 text-xs text-zinc-500">{status.railway_trigger}</p>
      </section>

      <section className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Run coding</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Server-side only. Drafts are stored as{" "}
          <code className="font-mono text-xs">ai_draft</code> and are not
          findings until Phase 4 review.
          {status.rate_limits
            ? ` Groq paced to ${status.rate_limits.rpm} RPM / ${status.rate_limits.tpm} TPM / ${status.rate_limits.rpd} RPD.`
            : " Chunk size stays small for host timeouts."}
        </p>
        {status.pending_to_code != null ? (
          <p className="mt-2 text-sm text-zinc-600">
            Pending to code:{" "}
            <span className="font-semibold">{status.pending_to_code}</span>
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <label className="text-xs text-zinc-500">
            Chunk limit
            <input
              type="number"
              min={1}
              max={status.provider === "groq" ? 5 : 20}
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value) || 2)}
              className="mt-1 block w-24 rounded-md border border-zinc-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-700">
            <input
              type="checkbox"
              checked={force}
              onChange={(e) => setForce(e.target.checked)}
            />
            Force re-code existing drafts
          </label>
          <button
            type="button"
            disabled={busy}
            onClick={runChunk}
            className="btn-primary disabled:opacity-60"
          >
            {busy ? "Running…" : "Run one chunk"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={runAllChunks}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-50 disabled:opacity-60"
          >
            Run remaining (looped chunks)
          </button>
        </div>
      </section>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {report ? (
        <section className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Last run report</h2>
          <p className="mt-2 text-sm text-zinc-600">
            {report.provider}/{report.model} · processed {report.processed} ·
            coded {report.coded} · skipped {report.skipped} · failed{" "}
            {report.failed}
          </p>
          <pre className="mt-3 max-h-96 overflow-auto rounded-md bg-zinc-950 p-4 text-xs text-zinc-100">
            {JSON.stringify(report, null, 2)}
          </pre>
        </section>
      ) : null}
    </div>
  );
}
