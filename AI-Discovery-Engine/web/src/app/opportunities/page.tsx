import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { buildSynthesis } from "@/lib/synthesis/build";
import { listEvidence, listSources } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export default async function OpportunitiesPage() {
  const [evidence, sources] = await Promise.all([
    listEvidence(),
    listSources(),
  ]);
  const snap = buildSynthesis(evidence, sources, "v1");

  return (
    <main className="page-shell">
      <PageHeader
        title="Findings"
        lead="Ideas worth studying next. More mentions do not mean a bigger market."
        actions={
          <>
            <Link href="/themes" className="btn-secondary">
              Themes
            </Link>
            <Link href="/brief" className="btn-primary">
              Opportunity brief
            </Link>
          </>
        }
      />

      <section className="mb-8 rounded-xl border border-zinc-900/10 bg-white/90 p-5 text-sm shadow-sm">
        <h2 className="font-semibold">{snap.rubric.name}</h2>
        <p className="mt-1 text-zinc-600">{snap.rubric.note}</p>
        <p className="mt-2 text-xs text-zinc-500">
          Weights — recurrence {snap.rubric.weights.evidence_recurrence}, metric
          link {snap.rubric.weights.metric_link_plausibility}, importance{" "}
          {snap.rubric.weights.user_importance}, researchability{" "}
          {snap.rubric.weights.researchability}. {snap.rubric.scale}
        </p>
      </section>

      <div className="space-y-6">
        {snap.opportunities.map((opp) => (
          <article
            key={opp.opportunity_id}
            id={opp.opportunity_id}
            className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-white">
                {opp.opportunity_id}
              </span>
              <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-strong)]">
                Rank {opp.priority_rank}
              </span>
              <span className="rounded bg-zinc-100 px-2 py-0.5">
                score {opp.rubric_scores.total}
              </span>
              <span className="rounded bg-zinc-100 px-2 py-0.5">
                {opp.evidence_footprint.public_item_count} public items
              </span>
            </div>
            <h2 className="mt-3 font-display text-2xl tracking-tight">
              {opp.title}
            </h2>

            <div className="callout callout--caution mt-3 px-3 py-2 text-xs">
              Bias: self-selected public posts · silent non-returners invisible ·
              counts ≠ customers
            </div>

            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">
                  Customer need / tension
                </dt>
                <dd className="mt-1 text-zinc-800">
                  {opp.customer_need_or_tension}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">
                  Journey context
                </dt>
                <dd className="mt-1 text-zinc-800">{opp.journey_context}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">
                  Workaround
                </dt>
                <dd className="mt-1 text-zinc-800">{opp.workaround}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">
                  Research implication
                </dt>
                <dd className="mt-1 text-zinc-800">{opp.research_implication}</dd>
              </div>
            </dl>

            <div className="mt-4 grid gap-3 text-xs text-zinc-600 sm:grid-cols-2">
              <div>
                <p className="uppercase tracking-wide text-zinc-500">
                  Evidence footprint
                </p>
                <p className="mt-1">
                  Sources: {opp.evidence_footprint.source_classes.join(", ") || "—"}
                </p>
                <p>
                  Dates: {opp.evidence_footprint.date_range.min || "—"} →{" "}
                  {opp.evidence_footprint.date_range.max || "—"}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-2 gap-y-1 font-mono">
                  {opp.evidence_footprint.evidence_ids.length === 0
                    ? "—"
                    : opp.evidence_footprint.evidence_ids.map((id) => (
                        <Link
                          key={id}
                          href={`/evidence?q=${encodeURIComponent(id)}`}
                          className="text-[var(--accent-strong)] underline-offset-2 hover:underline"
                        >
                          {id}
                        </Link>
                      ))}
                </p>
              </div>
              <div>
                <p className="uppercase tracking-wide text-zinc-500">
                  Return relationship
                </p>
                <p className="mt-1">
                  Stated repeat: {opp.return_relationship.stated_repeat_ids.length} ·
                  stated non-return:{" "}
                  {opp.return_relationship.stated_non_return_ids.length} ·
                  unknown/not stated:{" "}
                  {opp.return_relationship.unknown_or_not_stated_count}
                </p>
                <p className="mt-1">{opp.return_relationship.note}</p>
              </div>
              <div>
                <p className="uppercase tracking-wide text-zinc-500">
                  Segment clues
                </p>
                <p className="mt-1">
                  Categories: {opp.segment_clues.categories.join(", ") || "unknown"}
                </p>
                <p>Cities: {opp.segment_clues.cities.join(", ") || "unknown"}</p>
                <p className="mt-1 text-[var(--caution-fg)]">
                  {opp.segment_clues.caveat}
                </p>
              </div>
              <div>
                <p className="uppercase tracking-wide text-zinc-500">
                  Counterevidence
                </p>
                <p className="mt-1 flex flex-wrap gap-x-2 gap-y-1 font-mono">
                  {opp.counterevidence.evidence_ids.length === 0
                    ? "none matched"
                    : opp.counterevidence.evidence_ids.map((id) => (
                        <Link
                          key={id}
                          href={`/evidence?q=${encodeURIComponent(id)}`}
                          className="text-[var(--accent-strong)] underline-offset-2 hover:underline"
                        >
                          {id}
                        </Link>
                      ))}
                </p>
                <p className="mt-1">{opp.counterevidence.note}</p>
              </div>
            </div>

            <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-zinc-600">
              {opp.bias_and_confidence.slice(0, 4).map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </main>
  );
}
