"use client";

import { useMemo, useState } from "react";

type SourceOption = { source_id: string; platform: string };

type ImportResponse = {
  accepted?: number;
  rejected?: number;
  results?: Array<{
    ok: boolean;
    evidence_id?: string;
    warnings?: string[];
    code?: string;
    message?: string;
    input_index: number;
  }>;
  error?: string;
  result?: {
    ok: boolean;
    evidence_id?: string;
    warnings?: string[];
    code?: string;
    message?: string;
  };
  evidence?: { evidence_id: string };
};

const emptyForm = {
  source_id: "SRC-REDDIT",
  source_locator: "",
  content_excerpt: "",
  service_category: "",
  city: "",
  household_context: "",
  discovery_channel: "",
  booking_or_repeat_status: "unknown",
  journey_moment: "unknown",
  access_method: "manual",
};

export function ImportForm({ sources }: { sources: SourceOption[] }) {
  const [form, setForm] = useState(emptyForm);
  const [jsonText, setJsonText] = useState("");
  const [csvText, setCsvText] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ImportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sourceOptions = useMemo(() => sources, [sources]);

  async function submitForm(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          service_category: form.service_category || "unknown",
          city: form.city || "unknown",
          household_context: form.household_context || "unknown",
          discovery_channel: form.discovery_channel || "unknown",
        }),
      });
      const data = (await res.json()) as ImportResponse;
      if (!res.ok) {
        setError(data.result?.message || data.error || "Import failed");
        setReport(data);
      } else {
        setReport(data);
        setForm((prev) => ({
          ...emptyForm,
          source_id: prev.source_id,
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  async function submitJson() {
    setBusy(true);
    setError(null);
    setReport(null);
    try {
      const parsed = JSON.parse(jsonText) as unknown;
      const res = await fetch("/api/evidence/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = (await res.json()) as ImportResponse;
      if (!res.ok) {
        setError(data.error || "JSON import failed");
      }
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid JSON");
    } finally {
      setBusy(false);
    }
  }

  async function submitCsv() {
    setBusy(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch("/api/evidence/import", {
        method: "POST",
        headers: { "Content-Type": "text/csv" },
        body: csvText,
      });
      const data = (await res.json()) as ImportResponse;
      if (!res.ok) {
        setError(data.error || "CSV import failed");
      }
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV import error");
    } finally {
      setBusy(false);
    }
  }

  async function onFile(file: File | null) {
    if (!file) return;
    setBusy(true);
    setError(null);
    setReport(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/evidence/import", {
        method: "POST",
        body,
      });
      const data = (await res.json()) as ImportResponse;
      if (!res.ok) {
        setError(data.error || "File import failed");
      }
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "File import error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      <section className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Single item form</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Blank category/city/household/discovery become{" "}
          <code className="font-mono text-xs">unknown</code>. UC app / logged-in
          locators are blocked. PII is redacted on save.
        </p>
        <form onSubmit={submitForm} className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-zinc-500">
            source_id
            <select
              required
              value={form.source_id}
              onChange={(e) =>
                setForm((f) => ({ ...f, source_id: e.target.value }))
              }
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
            >
              {sourceOptions.map((s) => (
                <option key={s.source_id} value={s.source_id}>
                  {s.source_id}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-zinc-500">
            source_locator
            <input
              required
              value={form.source_locator}
              onChange={(e) =>
                setForm((f) => ({ ...f, source_locator: e.target.value }))
              }
              placeholder="https://… or manual-ref:…"
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-xs text-zinc-500 sm:col-span-2">
            content_excerpt
            <textarea
              required
              rows={4}
              value={form.content_excerpt}
              onChange={(e) =>
                setForm((f) => ({ ...f, content_excerpt: e.target.value }))
              }
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
            />
          </label>
          {(
            [
              ["service_category", "service_category"],
              ["city", "city"],
              ["household_context", "household_context"],
              ["discovery_channel", "discovery_channel"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="text-xs text-zinc-500">
              {label}
              <input
                value={form[key]}
                onChange={(e) =>
                  setForm((f) => ({ ...f, [key]: e.target.value }))
                }
                placeholder="leave blank → unknown"
                className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
              />
            </label>
          ))}
          <label className="text-xs text-zinc-500">
            journey_moment
            <select
              value={form.journey_moment}
              onChange={(e) =>
                setForm((f) => ({ ...f, journey_moment: e.target.value }))
              }
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
            >
              {[
                "unknown",
                "need_trigger",
                "discovery",
                "booking",
                "service_completion",
                "follow_up",
                "later_need",
                "repeat_decision",
                "other",
              ].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-zinc-500">
            booking_or_repeat_status
            <select
              value={form.booking_or_repeat_status}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  booking_or_repeat_status: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
            >
              {[
                "unknown",
                "not_stated",
                "stated_repeat",
                "stated_non_return",
                "insufficient_timing",
              ].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="btn-primary disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save evidence"}
            </button>
          </div>
        </form>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
          <h2 className="text-lg font-semibold">JSON batch</h2>
          <textarea
            rows={10}
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder='[{"source_id":"SRC-REDDIT","source_locator":"manual-ref:x","content_excerpt":"..."}]'
            className="mt-3 w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-xs"
          />
          <button
            type="button"
            disabled={busy}
            onClick={submitJson}
            className="mt-3 rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-50 disabled:opacity-60"
          >
            Import JSON
          </button>
        </div>

        <div className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
          <h2 className="text-lg font-semibold">CSV batch / file</h2>
          <textarea
            rows={8}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={
              "source_id,source_locator,content_excerpt\nSRC-REDDIT,manual-ref:y,\"excerpt here\""
            }
            className="mt-3 w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-xs"
          />
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={submitCsv}
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-50 disabled:opacity-60"
            >
              Import CSV text
            </button>
            <label className="cursor-pointer rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-50">
              Upload .csv / .json
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                className="hidden"
                onChange={(e) => onFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </div>
      </section>

      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      ) : null}

      {report ? (
        <section className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Import report</h2>
          <p className="mt-2 text-sm text-zinc-600">
            {typeof report.accepted === "number"
              ? `Accepted ${report.accepted}, rejected ${report.rejected ?? 0}`
              : report.evidence?.evidence_id
                ? `Created ${report.evidence.evidence_id}`
                : report.result?.evidence_id
                  ? `Created ${report.result.evidence_id}`
                  : "See details below"}
          </p>
          <pre className="mt-3 max-h-80 overflow-auto rounded-md bg-zinc-950 p-4 text-xs text-zinc-100">
            {JSON.stringify(report, null, 2)}
          </pre>
        </section>
      ) : null}
    </div>
  );
}
