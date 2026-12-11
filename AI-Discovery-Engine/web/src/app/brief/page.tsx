import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { buildSynthesis } from "@/lib/synthesis/build";
import { listEvidence, listSources } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export default async function BriefPage() {
  const [evidence, sources] = await Promise.all([
    listEvidence(),
    listSources(),
  ]);
  const snap = buildSynthesis(evidence, sources, "v1");
  const { brief } = snap;

  return (
    <main className="page-shell max-w-3xl">
      <PageHeader
        title="Opportunity brief"
        lead={`Slide-ready handoff for the next research steps. Generated ${brief.generated_at.slice(0, 10)} · ${brief.synthesis_version}.`}
        actions={
          <Link href="/opportunities" className="btn-secondary">
            Back to findings
          </Link>
        }
      />

      <section className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Headline</h2>
        <p className="mt-3 text-base leading-relaxed text-zinc-800">
          {brief.headline}
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Slide-ready bullets</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-zinc-800">
          {brief.slide_ready_bullets.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Shortlist</h2>
        <div className="mt-4 space-y-4">
          {brief.shortlist.map((o) => (
            <div key={o.opportunity_id} className="border-b border-zinc-100 pb-4 last:border-0">
              <Link
                href={`/opportunities#${o.opportunity_id}`}
                className="font-medium text-[var(--accent-strong)] hover:underline"
              >
                {o.opportunity_id}: {o.title}
              </Link>
              <p className="mt-1 text-sm text-zinc-700">{o.why_it_matters}</p>
              <p className="mt-1 text-xs text-zinc-500">
                {o.public_item_count} public items · {o.research_implication}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Interview gap questions</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-zinc-800">
          {brief.interview_gap_questions.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ol>
      </section>

      <section className="mt-6 rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Metric handoff</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-zinc-800">
          {brief.metric_handoff_notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>

      <section className="mt-6 rounded-xl border border-dashed border-amber-700/40 bg-amber-50/80 p-6">
        <h2 className="text-lg font-semibold text-amber-950">Limitations</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-amber-950">
          {brief.limitations.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
