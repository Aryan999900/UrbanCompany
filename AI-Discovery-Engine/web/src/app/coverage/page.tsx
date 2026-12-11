import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { buildCoverageSnapshot } from "@/lib/coverage";
import { listEvidence, listSources } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export default async function CoveragePage() {
  const [sources, evidence] = await Promise.all([
    listSources(),
    listEvidence(),
  ]);
  const snap = buildCoverageSnapshot(sources, evidence, "wave2");
  const bySource = Object.entries(snap.by_source).sort((a, b) => b[1] - a[1]);
  const maxSource = Math.max(1, ...bySource.map(([, n]) => n));

  return (
    <main className="page-shell">
      <PageHeader
        title="Coverage map"
        lead="Live corpus: 1,000 Groq drafts + 30 human-reviewed Wave 1 items. Counts are public items — not customers."
        actions={
          <Link href="/sources" className="btn-secondary">
            Source register
          </Link>
        }
      />

      <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Included evidence",
            value: snap.totals.evidence_included,
          },
          {
            label: "Excluded / screened out",
            value: snap.totals.evidence_excluded,
          },
          {
            label: "Customer-voice classes",
            value: snap.totals.customer_voice_classes,
          },
          {
            label: "Company disclosure items",
            value: snap.totals.company_disclosure_items,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-zinc-900/10 bg-white/90 p-5 shadow-sm"
          >
            <p className="text-xs uppercase tracking-wide text-zinc-500">
              {card.label}
            </p>
            <p className="mt-2 font-display text-3xl">{card.value}</p>
          </div>
        ))}
      </section>

      <section className="mb-8 rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Items by source</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Groq-coded Wave 2 scale plus restored Wave 1 human-reviewed items used
          for themes and opportunities.
        </p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {bySource.map(([id, n]) => (
            <li key={id} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{id}</span>
                <span className="tabular-nums text-zinc-500">{n}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full rounded-full bg-[var(--accent)]"
                  style={{ width: `${Math.round((n / maxSource) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mb-8 rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Included items by source class</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(snap.by_class).map(([cls, n]) => (
            <span
              key={cls}
              className="rounded-md border border-zinc-900/10 bg-zinc-50 px-3 py-1.5 text-sm"
            >
              {cls}{" "}
              <span className="font-semibold text-[var(--accent-strong)]">{n}</span>
            </span>
          ))}
        </div>
      </section>

      <section className="mb-8 overflow-x-auto rounded-xl border border-zinc-900/10 bg-white/90 shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-900/10 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Permission</th>
              <th className="px-4 py-3">Found</th>
              <th className="px-4 py-3">Screened</th>
              <th className="px-4 py-3">Included</th>
              <th className="px-4 py-3">Excluded</th>
              <th className="px-4 py-3">Date range</th>
            </tr>
          </thead>
          <tbody>
            {snap.rows.map((row) => (
              <tr
                key={row.source_id}
                className="border-b border-zinc-900/5 align-top last:border-0"
              >
                <td className="px-4 py-3">
                  <p className="font-medium">{row.source_id}</p>
                  <p className="max-w-xs text-xs text-zinc-500">{row.platform}</p>
                  {!row.customer_voice ? (
                    <p className="mt-1 text-xs font-medium text-[var(--caution-fg)]">
                      company disclosure channel
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3">{row.source_class}</td>
                <td className="px-4 py-3">{row.permission_check}</td>
                <td className="px-4 py-3">{row.found}</td>
                <td className="px-4 py-3">{row.screened}</td>
                <td className="px-4 py-3">{row.included}</td>
                <td className="px-4 py-3">{row.excluded}</td>
                <td className="px-4 py-3 text-xs text-zinc-600">
                  {row.published_date_min || "—"} →{" "}
                  {row.published_date_max || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-xl border border-dashed border-[var(--accent)]/30 bg-[var(--accent-soft)]/40 p-6">
        <h2 className="text-lg font-semibold">Bias & sampling notes</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-zinc-700">
          {snap.bias_notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-zinc-500">
          Snapshot generated {snap.generated_at}. Screening detail:{" "}
          <code className="font-mono">data/wave1/screening-log.json</code>
        </p>
      </section>
    </main>
  );
}
