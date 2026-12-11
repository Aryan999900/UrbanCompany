import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import correctionPack from "@/data/correction-examples-pack.json";
import golden from "@/data/golden-set.json";
import checklist from "@/data/quality-checklist.json";
import { listEvidence, listSources } from "@/lib/store/repository";
import { buildEvidenceLogSnapshot } from "@/lib/validation/build";
import type {
  CorrectionExamplesPack,
  GoldenSet,
  QualityChecklist,
} from "@/lib/validation/types";

export const dynamic = "force-dynamic";

function pct(agree: number, total: number): string {
  if (total === 0) return "—";
  return `${Math.round((agree / total) * 100)}%`;
}

export default async function EvidenceLogPage() {
  const [evidence, sources] = await Promise.all([
    listEvidence(),
    listSources(),
  ]);
  const log = buildEvidenceLogSnapshot({
    evidence,
    sources,
    golden: golden as GoldenSet,
    corrections: correctionPack as CorrectionExamplesPack,
    checklist: checklist as QualityChecklist,
  });
  const { agreement, golden_set, correction_examples, quality_checklist } =
    log;

  return (
    <main className="page-shell">
      <PageHeader
        title="Quality log"
        lead={`AI Evidence Log for Part 1 mentors. Golden set, agreement scores, and correction examples. ${golden_set.sample_size_caveat}`}
        actions={
          <>
            <Link href="/slide" className="btn-secondary">
              One-slide
            </Link>
            <Link href="/brief" className="btn-secondary">
              View brief
            </Link>
          </>
        }
      />

      <div className="mb-6 rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)] p-4 text-sm text-[var(--ink-muted)]">
        <p>
          <span className="font-medium text-[var(--foreground)]">
            Live corpus:
          </span>{" "}
          {log.sources_and_volume.evidence_n.toLocaleString()} public items —
          1,000 Groq drafts plus{" "}
          {log.sources_and_volume.reviewed_or_corrected.toLocaleString()}{" "}
          human-reviewed Wave 1 items (themes/findings use the reviewed pool
          only). Golden-set agreement audits n={agreement.n} — do not treat Groq
          drafts as findings.
        </p>
        <p className="mt-2">
          Share this page URL as the viewable AI Evidence Log. PII is redacted
          on import; production write APIs stay locked for mentor links.
        </p>
      </div>

      <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Included evidence",
            value: log.sources_and_volume.evidence_n,
          },
          {
            label: "Customer-voice items",
            value: log.sources_and_volume.customer_voice_n,
          },
          {
            label: "Golden-set size",
            value: agreement.n,
          },
          {
            label: "Overall exact agree",
            value: `${agreement.overall_exact.agree}/${agreement.overall_exact.total}`,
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
        <h2 className="text-lg font-semibold">Sources & volume</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Analyzed public items by source class (not customers). AI drafts
          remaining: {log.sources_and_volume.ai_draft_remaining}.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {Object.entries(log.sources_and_volume.by_source_class).map(
            ([cls, n]) => (
              <span
                key={cls}
                className="rounded-md border border-zinc-900/10 bg-[var(--surface-muted)] px-3 py-1.5 text-sm"
              >
                {cls}: <strong>{n}</strong>
              </span>
            ),
          )}
        </div>
        <p className="mt-3 text-xs text-zinc-500">
          Stratified golden sample:{" "}
          {Object.entries(agreement.stratification)
            .map(([k, v]) => `${k} ${v}`)
            .join(" · ")}
        </p>
      </section>

      <section className="mb-8 rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">
          Agreement by label dimension
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          Exact match engine (heuristic_v1 draft) vs independent human golden
          labels. Overall exact: {agreement.overall_exact.agree}/
          {agreement.overall_exact.total} (
          {pct(agreement.overall_exact.agree, agreement.overall_exact.total)}).
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                <th className="py-2 pr-4">Dimension</th>
                <th className="py-2 pr-4">Agree</th>
                <th className="py-2 pr-4">Total</th>
                <th className="py-2 pr-4">Rate</th>
                <th className="py-2">Disagree IDs</th>
              </tr>
            </thead>
            <tbody>
              {agreement.by_dimension.map((row) => (
                <tr
                  key={row.dimension}
                  className="border-b border-zinc-100 align-top"
                >
                  <td className="py-2 pr-4 font-medium">{row.dimension}</td>
                  <td className="py-2 pr-4">{row.agree}</td>
                  <td className="py-2 pr-4">{row.total}</td>
                  <td className="py-2 pr-4">{pct(row.agree, row.total)}</td>
                  <td className="py-2 font-mono text-xs text-zinc-600">
                    {row.disagree_ids.length
                      ? row.disagree_ids.join(", ")
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mb-8 rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">
          Disagreements ({agreement.disagreements.length})
        </h2>
        <div className="mt-4 space-y-4">
          {agreement.disagreements.map((d) => (
            <div
              key={d.evidence_id}
              className="rounded-lg border border-zinc-900/10 bg-[var(--surface-muted)]/60 p-4"
            >
              <div className="flex flex-wrap items-baseline gap-2">
                <Link
                  href={`/evidence?id=${d.evidence_id}`}
                  className="font-mono text-sm font-semibold text-[var(--accent-strong)] hover:underline"
                >
                  {d.evidence_id}
                </Link>
                <span className="text-xs text-zinc-500">{d.source_class}</span>
                <span className="text-xs text-zinc-500">
                  dims: {d.dimensions.join(", ")}
                </span>
              </div>
              <p className="mt-2 text-sm text-zinc-800">{d.notes}</p>
              <p className="mt-1 text-xs text-zinc-600">
                Root cause: {d.root_cause}
              </p>
              <p className="mt-2 font-mono text-[11px] leading-relaxed text-zinc-500">
                engine codes [{d.engine.codes.join(", ") || "∅"}] → human [
                {d.human.codes.join(", ") || "∅"}]
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-8 rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">
          Corrected / rejected AI examples
        </h2>
        <p className="mt-2 text-sm text-zinc-600">
          {correction_examples.note}
        </p>
        <div className="mt-4 space-y-4">
          {correction_examples.examples.map((ex) => (
            <div
              key={ex.example_id}
              className="border-b border-zinc-100 pb-4 last:border-0"
            >
              <p className="font-medium">
                {ex.example_id} · {ex.evidence_id} · {ex.source_class}
              </p>
              <p className="mt-1 text-sm text-zinc-700">
                {ex.original_excerpt_summary}
              </p>
              <p className="mt-2 font-mono text-xs text-zinc-600">
                AI [{ex.original_ai_codes.join(", ") || "∅"}] → corrected [
                {ex.corrected_codes.join(", ") || "∅"}]
              </p>
              <p className="mt-1 text-sm text-zinc-800">{ex.reason}</p>
              <p className="mt-1 text-xs text-zinc-500">
                {ex.root_cause}
                {ex.linked_correction_id
                  ? ` · ${ex.linked_correction_id}`
                  : ""}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-8 rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Quality checklist</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Signed off {quality_checklist.signed_off_at.slice(0, 10)} ·{" "}
          {quality_checklist.signed_off_by}
        </p>
        <ul className="mt-4 space-y-3">
          {quality_checklist.items.map((item) => (
            <li key={item.id} className="flex gap-3 text-sm">
              <span
                className={
                  item.status === "pass"
                    ? "font-semibold text-[var(--ok)]"
                    : "font-semibold text-amber-800"
                }
              >
                {item.status === "pass" ? "PASS" : item.status.toUpperCase()}
              </span>
              <span>
                <span className="font-medium text-zinc-900">{item.label}</span>
                <span className="mt-0.5 block text-xs text-zinc-500">
                  {item.notes}
                </span>
              </span>
            </li>
          ))}
        </ul>
        {quality_checklist.open_risks.length > 0 && (
          <div className="mt-6 rounded-lg border border-amber-900/15 bg-amber-50/80 p-4">
            <p className="text-sm font-medium text-amber-950">Open risks</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-950/80">
              {quality_checklist.open_risks.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Golden-set roster</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Source</th>
                <th className="py-2 pr-3">Themes</th>
                <th className="py-2">Notes</th>
              </tr>
            </thead>
            <tbody>
              {golden_set.items.map((item) => (
                <tr
                  key={item.evidence_id}
                  className="border-b border-zinc-100 align-top"
                >
                  <td className="py-2 pr-3 font-mono text-xs">
                    <Link
                      href={`/evidence?id=${item.evidence_id}`}
                      className="text-[var(--accent-strong)] hover:underline"
                    >
                      {item.evidence_id}
                    </Link>
                  </td>
                  <td className="py-2 pr-3">{item.source_class}</td>
                  <td className="py-2 pr-3 text-xs text-zinc-600">
                    {item.theme_tags.join(", ")}
                  </td>
                  <td className="py-2 text-xs text-zinc-600">{item.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-zinc-500">
          API: <code className="font-mono">GET /api/evidence-log</code> · Brief:{" "}
          <Link href="/brief" className="text-[var(--accent-strong)] hover:underline">
            /brief
          </Link>
        </p>
      </section>
    </main>
  );
}
