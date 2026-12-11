import Link from "next/link";
import { listEvidence, listSources } from "@/lib/store/repository";
import { buildSynthesis } from "@/lib/synthesis/build";
import { getReviewSummary } from "@/lib/review/apply";

export const dynamic = "force-dynamic";

const REVIEW_CLASSES = new Set(["app_review", "complaint_review"]);

export default async function Home() {
  const [sources, evidence, reviewSummary] = await Promise.all([
    listSources(),
    listEvidence(),
    getReviewSummary(),
  ]);

  const sourceById = new Map(sources.map((s) => [s.source_id, s]));
  const reviewCount = evidence.filter((e) => {
    const cls = sourceById.get(e.source_id)?.source_class;
    return cls != null && REVIEW_CLASSES.has(cls);
  }).length;
  const otherCount = evidence.length - reviewCount;
  const reviewShare =
    evidence.length === 0
      ? 0
      : Math.round((reviewCount / evidence.length) * 100);

  const byStatus = {
    pending: evidence.filter((e) => e.review_status === "pending").length,
    ai_draft: evidence.filter((e) => e.review_status === "ai_draft").length,
    reviewed: evidence.filter((e) => e.review_status === "reviewed").length,
    corrected: evidence.filter((e) => e.review_status === "corrected").length,
    excluded: evidence.filter((e) => e.review_status === "excluded").length,
  };

  const humanChecked = byStatus.reviewed + byStatus.corrected;

  const byClass: Record<string, number> = {};
  for (const item of evidence) {
    const cls = sourceById.get(item.source_id)?.source_class ?? "other";
    byClass[cls] = (byClass[cls] ?? 0) + 1;
  }

  const snap = buildSynthesis(evidence, sources, "v1");
  const topOpps = snap.opportunities.slice(0, 3);

  const workspace = [
    {
      href: "/walkthrough",
      title: "Mentor tour",
      body: "Five steps from corpus → themes → Evidence Log → Parts 2–3 handoff.",
    },
    {
      href: "/evidence",
      title: "Browse evidence",
      body: `${evidence.length.toLocaleString()} items (Groq drafts + human-reviewed Wave 1) with provenance and filters.`,
    },
    {
      href: "/review",
      title: "Review AI labels",
      body: `${reviewSummary.blocking_ai_drafts} drafts waiting · ${reviewSummary.corrections} corrections logged.`,
    },
    {
      href: "/opportunities",
      title: "Opportunity shortlist",
      body: `${snap.opportunities.length} candidates ranked for follow-up research.`,
    },
    {
      href: "/evidence-log",
      title: "Quality log",
      body: "Golden set, agreement tables, and correction examples.",
    },
    {
      href: "/brief",
      title: "Discovery brief",
      body: "Slide-ready handoff for Parts 2–3 interviews and metrics.",
    },
  ];

  const pipeline = [
    { label: "AI draft", n: byStatus.ai_draft, tone: "warn" as const },
    { label: "Reviewed", n: byStatus.reviewed, tone: "ok" as const },
    { label: "Corrected", n: byStatus.corrected, tone: "ok" as const },
    { label: "Pending", n: byStatus.pending, tone: "muted" as const },
    { label: "Excluded", n: byStatus.excluded, tone: "muted" as const },
  ];

  return (
    <main className="page-shell flex flex-col gap-14 sm:gap-16">
      <header className="rise-in mx-auto max-w-3xl text-center">
        <h1 className="page-title">AI Discovery Engine</h1>
        <p className="page-lead mx-auto mt-4 text-center sm:text-lg">
          Explore public customer conversations about home services — coded,
          reviewed, and compared so repeat-booking hypotheses stay tied to
          evidence.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/walkthrough" className="btn-primary">
            5-step mentor tour
          </Link>
          <Link href="/slide" className="btn-secondary">
            One-slide workflow
          </Link>
        </div>
      </header>

      <section
        className="rise-in rise-in-delay-1"
        aria-label="Corpus overview"
      >
        <div className="surface-hero p-6 sm:p-8">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <p className="text-sm font-medium text-[var(--ink-muted)]">
                Total evidence
              </p>
              <p className="metric-value mt-3 text-5xl text-[var(--foreground)] sm:text-6xl">
                {evidence.length.toLocaleString()}
              </p>
              <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-[var(--ink-muted)]">
                Live corpus:{" "}
                <span className="font-medium text-[var(--foreground)]">
                  {humanChecked.toLocaleString()} human-reviewed Wave 1
                </span>{" "}
                items for themes/findings, plus{" "}
                <span className="font-medium text-[var(--foreground)]">
                  {byStatus.ai_draft.toLocaleString()} Groq drafts
                </span>{" "}
                for scale ({reviewCount.toLocaleString()} store & complaint ·{" "}
                {otherCount.toLocaleString()} other).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Link href="/sources" className="surface block p-4">
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  Sources
                </p>
                <p className="metric-value mt-2 text-3xl">{sources.length}</p>
              </Link>
              <Link href="/review" className="surface block p-4">
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  Human-checked
                </p>
                <p className="metric-value mt-2 text-3xl">{humanChecked}</p>
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  {byStatus.ai_draft.toLocaleString()} AI drafts left
                </p>
              </Link>
            </div>
          </div>

          <div className="mt-8">
            <div
              className="progress-track h-2"
              role="img"
              aria-label={`${reviewShare}% store and complaint reviews, ${100 - reviewShare}% other sources`}
            >
              <div className="flex h-full w-full">
                <div
                  className="progress-fill"
                  style={{ width: `${reviewShare}%` }}
                />
                <div
                  className="progress-fill progress-fill--secondary h-full"
                  style={{ width: `${100 - reviewShare}%` }}
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-[var(--ink-muted)]">
              <span className="legend-swatch legend-swatch--accent" /> solid =
              store &amp; complaint reviews ·{" "}
              <span className="legend-swatch legend-swatch--secondary" />{" "}
              striped = other public talk
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Link
                href="/evidence"
                className="rounded-2xl bg-[var(--surface-muted)] px-4 py-3 transition hover:bg-[var(--accent-soft)]"
              >
                <p className="text-sm">
                  <span className="legend-swatch legend-swatch--accent mr-1.5" />
                  <span className="metric-value text-lg">
                    {reviewCount.toLocaleString()}
                  </span>{" "}
                  <span className="font-medium">store & complaint reviews</span>
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  App Store, Play Store, Trustpilot, complaint forums
                </p>
              </Link>
              <Link
                href="/evidence"
                className="rounded-2xl bg-[var(--surface-muted)] px-4 py-3 transition hover:bg-[var(--accent-soft)]"
              >
                <p className="text-sm">
                  <span className="legend-swatch legend-swatch--secondary mr-1.5" />
                  <span className="metric-value text-lg">
                    {otherCount.toLocaleString()}
                  </span>{" "}
                  <span className="font-medium">other public talk</span>
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  Reddit, YouTube, social, company disclosures
                </p>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section
        className="rise-in rise-in-delay-1 grid gap-5 lg:grid-cols-2"
        aria-labelledby="pipeline-heading"
      >
        <div className="surface p-6 sm:p-7">
          <h2 id="pipeline-heading" className="section-title">
            Review pipeline
          </h2>
          <p className="section-lead">
            Where each evidence item stands right now.
          </p>
          <ul className="mt-6 space-y-4">
            {pipeline.map((row) => {
              const pct =
                evidence.length === 0
                  ? 0
                  : Math.round((row.n / evidence.length) * 100);
              return (
                <li key={row.label}>
                  <div className="mb-1.5 flex justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <span
                        className={
                          row.tone === "ok"
                            ? "status-dot status-dot--ok"
                            : row.tone === "warn"
                              ? "status-dot status-dot--warn"
                              : "status-dot status-dot--muted"
                        }
                        aria-hidden
                      />
                      {row.label}
                    </span>
                    <span className="tabular-nums text-[var(--ink-muted)]">
                      {row.n.toLocaleString()} · {pct}%
                    </span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={
                        row.tone === "ok"
                          ? "progress-fill progress-fill--ok"
                          : row.tone === "warn"
                            ? "progress-fill progress-fill--warn"
                            : "progress-fill progress-fill--muted"
                      }
                      style={{ width: `${pct}%` }}
                      role="img"
                      aria-label={`${row.label}: ${pct}%`}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          <Link href="/review" className="btn-primary mt-7">
            Open review workspace
          </Link>
        </div>

        <div className="surface p-6 sm:p-7">
          <h2 className="section-title">Evidence by source type</h2>
          <p className="section-lead">
            “Review” marks store and complaint classes (
            {reviewCount.toLocaleString()} items).
          </p>
          <ul className="mt-6 space-y-2">
            {Object.entries(byClass)
              .sort((a, b) => b[1] - a[1])
              .map(([cls, n]) => (
                <li
                  key={cls}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[var(--surface-muted)] px-3.5 py-3 text-sm"
                >
                  <span className="flex flex-wrap items-center gap-2 font-medium">
                    {cls.replaceAll("_", " ")}
                    {REVIEW_CLASSES.has(cls) ? (
                      <span className="chip">review</span>
                    ) : null}
                  </span>
                  <span className="tabular-nums font-semibold">
                    {n.toLocaleString()}
                  </span>
                </li>
              ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link href="/sources" className="btn-secondary">
              Sources
            </Link>
            <Link href="/coverage" className="btn-secondary">
              Coverage
            </Link>
          </div>
        </div>
      </section>

      <section
        className="rise-in rise-in-delay-2"
        aria-labelledby="findings-heading"
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="findings-heading" className="section-title">
              Top opportunities
            </h2>
            <p className="section-lead">
              From reviewed customer-voice evidence only.
            </p>
          </div>
          <Link href="/opportunities" className="btn-secondary">
            All findings
          </Link>
        </div>
        <div className="grid gap-3">
          {topOpps.map((o, i) => (
            <Link
              key={o.opportunity_id}
              href={`/opportunities#${o.opportunity_id}`}
              className="surface flex gap-4 p-5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-sm font-semibold text-[var(--accent-strong)]">
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="font-semibold tracking-tight">{o.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-muted)]">
                  {o.customer_need_or_tension}
                </p>
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  {o.evidence_footprint.public_item_count} public items · score{" "}
                  {o.rubric_scores.total}
                </p>
              </div>
            </Link>
          ))}
          {topOpps.length === 0 ? (
            <p className="surface p-6 text-sm text-[var(--ink-muted)]">
              No opportunities yet — finish review on customer-voice items.
            </p>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="workspace-heading">
        <h2 id="workspace-heading" className="section-title">
          Workspaces
        </h2>
        <p className="section-lead">
          Jump to any part of the research trail.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {workspace.map((item) => (
            <Link key={item.href} href={item.href} className="surface p-5">
              <p className="font-semibold tracking-tight">{item.title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                {item.body}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
