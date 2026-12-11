import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { listSources } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export default async function SourcesPage() {
  const sources = await listSources();

  return (
    <main className="page-shell">
      <PageHeader
        title="Sources"
        lead="Where we looked for public conversations. Permission and funnel counts stay visible."
        actions={
          <Link href="/coverage" className="btn-secondary">
            Coverage map
          </Link>
        }
      />

      <div className="surface overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs uppercase tracking-wide text-[var(--ink-muted)]">
            <tr>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Class</th>
              <th className="px-4 py-3">Access</th>
              <th className="px-4 py-3">Permission</th>
              <th className="px-4 py-3">Found</th>
              <th className="px-4 py-3">Screened</th>
              <th className="px-4 py-3">Included</th>
              <th className="px-4 py-3">Excluded</th>
            </tr>
          </thead>
          <tbody>
            {sources.map((source) => (
              <tr
                key={source.source_id}
                className="border-b border-zinc-900/5 align-top last:border-0"
              >
                <td className="px-4 py-3">
                  <p className="font-medium">{source.source_id}</p>
                  <p className="text-xs text-zinc-500">{source.platform}</p>
                  <p className="mt-1 max-w-xs text-xs text-zinc-500">
                    {source.query_or_selection_rule}
                  </p>
                </td>
                <td className="px-4 py-3">{source.source_class}</td>
                <td className="px-4 py-3">{source.access_method}</td>
                <td className="px-4 py-3">
                  <span
                    className={
                      source.permission_check === "pass"
                        ? "rounded bg-[var(--accent-soft)] px-2 py-0.5 text-xs text-[var(--accent-strong)]"
                        : source.permission_check === "conditional"
                          ? "rounded bg-[var(--caution-bg)] px-2 py-0.5 text-xs text-[var(--caution-fg)]"
                          : "rounded bg-[var(--surface-muted)] px-2 py-0.5 text-xs text-[var(--ink-muted)]"
                    }
                  >
                    {source.permission_check}
                  </span>
                </td>
                <td className="px-4 py-3">{source.found}</td>
                <td className="px-4 py-3">{source.screened}</td>
                <td className="px-4 py-3">{source.included}</td>
                <td className="px-4 py-3">{source.excluded}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
