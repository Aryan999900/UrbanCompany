import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { buildSynthesis } from "@/lib/synthesis/build";
import { listEvidence, listSources } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export default async function ThemesPage() {
  const [evidence, sources] = await Promise.all([
    listEvidence(),
    listSources(),
  ]);
  const snap = buildSynthesis(evidence, sources, "v1");

  return (
    <main className="page-shell">
      <PageHeader
        title="Themes"
        lead="Groups of similar customer comments. Counts are public posts — not people."
        actions={
          <Link href="/opportunities" className="btn-primary">
            Opportunity shortlist
          </Link>
        }
      />

      <div className="mb-6 rounded-xl border border-dashed border-amber-700/30 bg-amber-50/70 p-4 text-sm text-amber-950">
        {snap.global_bias_banners[0]}
      </div>

      <div className="space-y-4">
        {snap.themes.map((theme) => (
          <article
            key={theme.theme_id}
            className="rounded-xl border border-zinc-900/10 bg-white/90 p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-white">
                {theme.theme_id}
              </span>
              <span className="rounded bg-zinc-100 px-2 py-0.5">
                {theme.public_item_count} public items
              </span>
              {theme.source_classes.map((c) => (
                <span key={c} className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[var(--accent-strong)]">
                  {c}
                </span>
              ))}
            </div>
            <h2 className="mt-3 font-display text-2xl tracking-tight">
              {theme.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-700">
              {theme.summary}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {theme.primary_codes.map((c) => (
                <span
                  key={c}
                  className="rounded bg-zinc-100 px-2 py-0.5 text-xs"
                >
                  {c}
                </span>
              ))}
            </div>
            <dl className="mt-4 grid gap-3 text-xs text-zinc-600 sm:grid-cols-2">
              <div>
                <dt className="uppercase tracking-wide text-zinc-500">
                  Supporting evidence IDs
                </dt>
                <dd className="mt-1 flex flex-wrap gap-x-2 gap-y-1 font-mono">
                  {theme.evidence_ids.length === 0
                    ? "—"
                    : theme.evidence_ids.map((id) => (
                        <Link
                          key={id}
                          href={`/evidence?q=${encodeURIComponent(id)}`}
                          className="text-[var(--accent-strong)] underline-offset-2 hover:underline"
                        >
                          {id}
                        </Link>
                      ))}
                </dd>
              </div>
              <div>
                <dt className="uppercase tracking-wide text-zinc-500">
                  Counterevidence
                </dt>
                <dd className="mt-1">
                  <span className="flex flex-wrap gap-x-2 gap-y-1 font-mono">
                    {theme.counterevidence_ids.length === 0
                      ? "none found"
                      : theme.counterevidence_ids.map((id) => (
                          <Link
                            key={id}
                            href={`/evidence?q=${encodeURIComponent(id)}`}
                            className="text-[var(--accent-strong)] underline-offset-2 hover:underline"
                          >
                            {id}
                          </Link>
                        ))}
                  </span>
                  <p className="mt-1 text-zinc-600">{theme.counterevidence_note}</p>
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-amber-900">{theme.bias_banner}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
