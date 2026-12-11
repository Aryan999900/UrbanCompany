import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { listEvidence, listSources } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

function AiDraftPreview({ raw }: { raw: string }) {
  try {
    const parsed = JSON.parse(raw) as {
      draft?: {
        observed_statement?: string;
        interpretation?: string;
      };
      provider?: string;
      guard_notes?: string[];
    };
    return (
      <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-3.5 text-xs text-[var(--ink-muted)]">
        <p className="font-semibold text-[var(--accent-strong)]">
          AI draft (unreviewed)
          {parsed.provider ? ` · ${parsed.provider}` : ""}
        </p>
        {parsed.draft?.observed_statement ? (
          <p className="mt-2 text-[var(--foreground)]">
            <span className="font-medium text-[var(--ink-muted)]">Observed:</span>{" "}
            {parsed.draft.observed_statement}
          </p>
        ) : null}
        {parsed.draft?.interpretation ? (
          <p className="mt-1.5 text-[var(--foreground)]">
            <span className="font-medium text-[var(--ink-muted)]">
              Interpretation:
            </span>{" "}
            {parsed.draft.interpretation}
          </p>
        ) : null}
        {parsed.guard_notes && parsed.guard_notes.length > 0 ? (
          <p className="mt-1.5">
            Guards: {parsed.guard_notes.join("; ")}
          </p>
        ) : null}
      </div>
    );
  } catch {
    return (
      <p className="mt-3 text-xs text-[var(--ink-muted)]">
        AI draft present (unparsed)
      </p>
    );
  }
}

type SearchParams = Promise<{
  source_id?: string;
  review_status?: string;
  q?: string;
  page?: string;
}>;

const PAGE_SIZE = 50;

export default async function EvidencePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const [allEvidence, sources] = await Promise.all([
    listEvidence(),
    listSources(),
  ]);

  let evidence = allEvidence;
  if (params.source_id) {
    evidence = evidence.filter((e) => e.source_id === params.source_id);
  }
  if (params.review_status) {
    evidence = evidence.filter((e) => e.review_status === params.review_status);
  }
  if (params.q) {
    const q = params.q.toLowerCase();
    evidence = evidence.filter(
      (e) =>
        e.content_excerpt.toLowerCase().includes(q) ||
        e.evidence_id.toLowerCase().includes(q),
    );
  }

  const pageCount = Math.max(1, Math.ceil(evidence.length / PAGE_SIZE));
  const requested = Number.parseInt(params.page ?? "1", 10);
  const safePage = Number.isFinite(requested)
    ? Math.min(Math.max(requested, 1), pageCount)
    : 1;
  const pageItems = evidence.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const query = new URLSearchParams();
  if (params.source_id) query.set("source_id", params.source_id);
  if (params.review_status) query.set("review_status", params.review_status);
  if (params.q) query.set("q", params.q);
  const baseQs = query.toString();

  const bySource: Record<string, number> = {};
  for (const item of allEvidence) {
    bySource[item.source_id] = (bySource[item.source_id] || 0) + 1;
  }
  const sourceCounts = Object.entries(bySource).sort((a, b) => b[1] - a[1]);

  return (
    <main className="page-shell">
      <PageHeader
        title="Evidence"
        lead={`${evidence.length} matching · ${allEvidence.length} total (Groq drafts + Wave 1 reviewed) · page ${safePage}/${pageCount}. Bulk imports stay ai_draft until reviewed.`}
        actions={
          <Link href="/evidence/import" className="btn-primary">
            Import evidence
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {(() => {
          const allQs = new URLSearchParams(baseQs);
          allQs.delete("source_id");
          allQs.delete("page");
          const allHref = allQs.toString()
            ? `/evidence?${allQs.toString()}`
            : "/evidence";
          return (
            <Link
              href={allHref}
              className={`rounded-md border px-3 py-1.5 text-sm ${
                !params.source_id
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 font-semibold"
                  : "border-[var(--border)] bg-white"
              }`}
            >
              All {allEvidence.length}
            </Link>
          );
        })()}
        {sourceCounts.map(([id, n]) => {
          const qs = new URLSearchParams(baseQs);
          qs.set("source_id", id);
          qs.delete("page");
          return (
            <Link
              key={id}
              href={`/evidence?${qs.toString()}`}
              className={`rounded-md border px-3 py-1.5 text-sm ${
                params.source_id === id
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 font-semibold"
                  : "border-[var(--border)] bg-white"
              }`}
            >
              {id.replace("SRC-", "")} {n}
            </Link>
          );
        })}
      </div>

      <form className="surface mb-6 grid gap-3 p-4 sm:grid-cols-4">
        <label className="text-sm font-medium text-[var(--ink-muted)]">
          Source
          <select
            name="source_id"
            defaultValue={params.source_id ?? ""}
            className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
          >
            <option value="">All</option>
            {sources.map((s) => (
              <option key={s.source_id} value={s.source_id}>
                {s.source_id} ({bySource[s.source_id] || 0})
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-[var(--ink-muted)]">
          Review status
          <select
            name="review_status"
            defaultValue={params.review_status ?? ""}
            className="mt-1 min-h-11 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
          >
            <option value="">All</option>
            {["pending", "ai_draft", "reviewed", "corrected", "excluded"].map(
              (s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ),
            )}
          </select>
        </label>
        <label className="text-sm font-medium text-[var(--ink-muted)] sm:col-span-2">
          Search
          <div className="mt-1 flex gap-2">
            <input
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="ID or excerpt"
              className="min-h-11 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-sm"
            />
            <button type="submit" className="btn-primary shrink-0">
              Filter
            </button>
          </div>
        </label>
      </form>

      <div className="space-y-4">
        {pageItems.map((item) => (
          <article key={item.evidence_id} className="surface p-5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-zinc-900 px-2 py-0.5 font-mono text-white">
                {item.evidence_id}
              </span>
              <span className="rounded bg-zinc-100 px-2 py-0.5">
                {item.source_id}
              </span>
              <span className="rounded bg-zinc-100 px-2 py-0.5">
                {item.review_status}
              </span>
              <span className="rounded bg-zinc-100 px-2 py-0.5">
                {item.journey_moment}
              </span>
              {item.duplicate_of ? (
                <span className="rounded bg-[var(--caution-bg)] px-2 py-0.5 text-[var(--caution-fg)]">
                  dup of {item.duplicate_of}
                  {item.duplicate_disposition
                    ? ` · ${item.duplicate_disposition}`
                    : ""}
                </span>
              ) : null}
            </div>
            <p className="mt-3 text-sm leading-relaxed text-zinc-800">
              {item.content_excerpt}
            </p>
            {item.codes.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {item.codes.map((code) => (
                  <span
                    key={code}
                    className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-xs text-[var(--accent-strong)]"
                  >
                    {code}
                  </span>
                ))}
              </div>
            ) : null}
            {item.ai_output ? (
              <AiDraftPreview raw={item.ai_output} />
            ) : null}
            <dl className="mt-4 grid gap-2 text-xs text-zinc-500 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <dt className="uppercase tracking-wide">Locator</dt>
                <dd className="mt-0.5 break-all text-zinc-700">
                  {item.source_locator}
                </dd>
              </div>
              <div>
                <dt className="uppercase tracking-wide">Collected</dt>
                <dd className="mt-0.5 text-zinc-700">
                  {item.collected_at} · {item.access_method}
                </dd>
              </div>
              <div>
                <dt className="uppercase tracking-wide">Category / city</dt>
                <dd className="mt-0.5 text-zinc-700">
                  {item.service_category} / {item.city}
                </dd>
              </div>
              <div>
                <dt className="uppercase tracking-wide">Repeat status</dt>
                <dd className="mt-0.5 text-zinc-700">
                  {item.booking_or_repeat_status}
                </dd>
              </div>
            </dl>
          </article>
        ))}
        {pageItems.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500">
            No evidence matched these filters.
          </p>
        ) : null}
      </div>

      {pageCount > 1 ? (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {safePage > 1 ? (
            <Link
              href={`/evidence?${baseQs}${baseQs ? "&" : ""}page=${safePage - 1}`}
              className="btn-secondary"
            >
              ← Previous
            </Link>
          ) : null}
          <span className="text-sm font-medium text-[var(--ink-muted)]">
            Page {safePage} / {pageCount}
          </span>
          {safePage < pageCount ? (
            <Link
              href={`/evidence?${baseQs}${baseQs ? "&" : ""}page=${safePage + 1}`}
              className="btn-secondary"
            >
              Next →
            </Link>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}
