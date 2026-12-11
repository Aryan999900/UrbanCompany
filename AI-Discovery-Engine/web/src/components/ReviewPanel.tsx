"use client";

import { useEffect, useState } from "react";
import type { EvidenceItem } from "@/lib/types";
import type { ReviewSummary } from "@/lib/review/types";

type Props = {
  initialItems: EvidenceItem[];
  sources: string[];
  initialSummary: ReviewSummary;
  codebookCodes: string[];
};

function parseAi(raw: string | null) {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as {
      draft?: { observed_statement?: string; interpretation?: string };
      provider?: string;
    };
  } catch {
    return null;
  }
}

export function ReviewPanel({
  initialItems,
  sources,
  initialSummary,
  codebookCodes,
}: Props) {
  const [items, setItems] = useState(initialItems);
  const [summary, setSummary] = useState(initialSummary);
  const [sourceId, setSourceId] = useState("");
  const [status, setStatus] = useState("ai_draft");
  const [journey, setJourney] = useState("");
  const [code, setCode] = useState("");
  const [unknownsOnly, setUnknownsOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialItems.find((i) => i.review_status === "ai_draft")?.evidence_id ??
      initialItems[0]?.evidence_id ??
      null,
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const selected = items.find((i) => i.evidence_id === selectedId) ?? null;
  const [form, setForm] = useState({
    codes: "" as string,
    journey_moment: "unknown",
    booking_or_repeat_status: "unknown",
    service_category: "unknown",
    city: "unknown",
    household_context: "unknown",
    discovery_channel: "unknown",
    sentiment: "" as string,
    duplicate_disposition: "" as string,
    correction_reason: "",
  });

  useEffect(() => {
    if (!selected) return;
    setForm({
      codes: selected.codes.join(", "),
      journey_moment: selected.journey_moment,
      booking_or_repeat_status: selected.booking_or_repeat_status,
      service_category: selected.service_category,
      city: selected.city,
      household_context: selected.household_context,
      discovery_channel: selected.discovery_channel,
      sentiment: selected.sentiment ?? "",
      duplicate_disposition: selected.duplicate_disposition ?? "",
      correction_reason: selected.correction_reason ?? "",
    });
  }, [selected]);

  const filtered = items.filter((item) => {
    if (sourceId && item.source_id !== sourceId) return false;
    if (status && item.review_status !== status) return false;
    if (journey && item.journey_moment !== journey) return false;
    if (code && !item.codes.includes(code)) return false;
    if (unknownsOnly) {
      const unknownish =
        item.city === "unknown" ||
        item.household_context === "unknown" ||
        item.discovery_channel === "unknown" ||
        item.booking_or_repeat_status === "unknown" ||
        item.booking_or_repeat_status === "not_stated";
      if (!unknownish) return false;
    }
    return true;
  });

  async function refreshSummary() {
    const res = await fetch("/api/review");
    setSummary((await res.json()) as ReviewSummary);
  }

  async function submit(action: "approve" | "correct" | "exclude") {
    if (!selected) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          evidence_id: selected.evidence_id,
          action,
          codes: form.codes
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean),
          journey_moment: form.journey_moment,
          booking_or_repeat_status: form.booking_or_repeat_status,
          service_category: form.service_category || "unknown",
          city: form.city || "unknown",
          household_context: form.household_context || "unknown",
          discovery_channel: form.discovery_channel || "unknown",
          sentiment: form.sentiment || null,
          duplicate_disposition: form.duplicate_disposition || null,
          correction_reason:
            action === "correct"
              ? form.correction_reason || "Human correction"
              : undefined,
          exclusion_or_correction_reason:
            action === "exclude"
              ? form.correction_reason || "Excluded in review"
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Review failed");
        return;
      }
      const updated = data.evidence as EvidenceItem;
      setItems((prev) =>
        prev.map((i) => (i.evidence_id === updated.evidence_id ? updated : i)),
      );
      await refreshSummary();
      setMessage(
        `${action} saved for ${updated.evidence_id} → ${updated.review_status}`,
      );
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Network error");
    } finally {
      setBusy(false);
    }
  }

  const ai = parseAi(selected?.ai_output ?? null);

  return (
    <div className="space-y-6">
      <section className="grid gap-3 rounded-xl border border-zinc-900/10 bg-white/90 p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Ready for synthesis", summary.ready_for_synthesis ? "yes" : "no"],
          ["Blocking drafts", String(summary.blocking_ai_drafts)],
          ["Corrections logged", String(summary.corrections)],
          ["Reviewed", String(summary.by_status.reviewed ?? 0)],
          ["Corrected", String(summary.by_status.corrected ?? 0)],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="text-xs uppercase tracking-wide text-zinc-500">
              {label}
            </p>
            <p className="mt-1 font-display text-2xl">{value}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-3 rounded-xl border border-zinc-900/10 bg-white/90 p-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
        <label className="text-xs text-zinc-500">
          Source
          <select
            value={sourceId}
            onChange={(e) => setSourceId(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-300 px-2 py-2"
          >
            <option value="">All</option>
            {sources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-zinc-500">
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-300 px-2 py-2"
          >
            <option value="">All</option>
            {["ai_draft", "reviewed", "corrected", "excluded", "pending"].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ),
            )}
          </select>
        </label>
        <label className="text-xs text-zinc-500">
          Journey
          <select
            value={journey}
            onChange={(e) => setJourney(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-300 px-2 py-2"
          >
            <option value="">All</option>
            {[
              "need_trigger",
              "discovery",
              "booking",
              "service_completion",
              "follow_up",
              "later_need",
              "repeat_decision",
              "other",
              "unknown",
            ].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-zinc-500">
          Code
          <select
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="mt-1 w-full rounded-md border border-zinc-300 px-2 py-2"
          >
            <option value="">All</option>
            {codebookCodes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-end gap-2 pb-2 text-sm text-zinc-700">
          <input
            type="checkbox"
            checked={unknownsOnly}
            onChange={(e) => setUnknownsOnly(e.target.checked)}
          />
          Unknowns only
        </label>
        <div className="flex items-end text-xs text-zinc-500">
          Showing {filtered.length}/{items.length}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <div className="max-h-[70vh] space-y-2 overflow-y-auto rounded-xl border border-zinc-900/10 bg-white/90 p-3 shadow-sm">
          {filtered.map((item) => (
            <button
              key={item.evidence_id}
              type="button"
              onClick={() => setSelectedId(item.evidence_id)}
              className={`w-full rounded-lg border px-3 py-3 text-left text-sm transition ${
                selectedId === item.evidence_id
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                  : "border-zinc-900/10 hover:bg-zinc-50"
              }`}
            >
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="font-mono">{item.evidence_id}</span>
                <span className="rounded bg-zinc-100 px-1.5">{item.review_status}</span>
                <span className="rounded bg-zinc-100 px-1.5">{item.source_id}</span>
              </div>
              <p className="mt-2 line-clamp-2 text-zinc-700">
                {item.content_excerpt}
              </p>
            </button>
          ))}
          {filtered.length === 0 ? (
            <p className="p-4 text-center text-sm text-zinc-500">No matches</p>
          ) : null}
        </div>

        <div className="rounded-xl border border-zinc-900/10 bg-white/90 p-5 shadow-sm">
          {!selected ? (
            <p className="text-sm text-zinc-500">Select an evidence item.</p>
          ) : (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl">{selected.evidence_id}</h2>
                <p className="mt-1 text-xs text-zinc-500">
                  {selected.source_id} · {selected.source_locator}
                </p>
              </div>
              <p className="text-sm leading-relaxed text-zinc-800">
                {selected.content_excerpt}
              </p>
              {ai ? (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-xs text-[var(--ink-muted)]">
                  <p className="font-semibold text-[var(--accent-strong)]">
                    AI draft ({ai.provider || "unknown"}) — unreviewed until you
                    act
                  </p>
                  <p className="mt-2 text-[var(--foreground)]">
                    <span className="font-medium text-[var(--ink-muted)]">
                      Observed:
                    </span>{" "}
                    {ai.draft?.observed_statement}
                  </p>
                  <p className="mt-1.5 text-[var(--foreground)]">
                    <span className="font-medium text-[var(--ink-muted)]">
                      Interpretation:
                    </span>{" "}
                    {ai.draft?.interpretation}
                  </p>
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-zinc-500 sm:col-span-2">
                  codes (comma-separated)
                  <input
                    value={form.codes}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, codes: e.target.value }))
                    }
                    className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                  />
                </label>
                {(
                  [
                    ["journey_moment", "journey_moment"],
                    ["booking_or_repeat_status", "booking_or_repeat_status"],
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
                      className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                    />
                  </label>
                ))}
                <label className="text-xs text-zinc-500">
                  duplicate_disposition
                  <select
                    value={form.duplicate_disposition}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        duplicate_disposition: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                  >
                    <option value="">none</option>
                    <option value="include">include</option>
                    <option value="exclude">exclude</option>
                    <option value="merge">merge</option>
                  </select>
                </label>
                <label className="text-xs text-zinc-500 sm:col-span-2">
                  correction / exclusion reason
                  <textarea
                    rows={2}
                    value={form.correction_reason}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        correction_reason: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => submit("approve")}
                  className="btn-primary disabled:opacity-60"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => submit("correct")}
                  className="rounded-md border border-zinc-300 px-4 py-2 text-sm hover:bg-zinc-50 disabled:opacity-60"
                >
                  Correct & save
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => submit("exclude")}
                  className="rounded-md border border-red-200 px-4 py-2 text-sm text-red-800 hover:bg-red-50 disabled:opacity-60"
                >
                  Exclude
                </button>
              </div>
              {message ? (
                <p className="text-sm text-zinc-600">{message}</p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
