import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";

export const dynamic = "force-dynamic";

const FLOW = [
  {
    title: "Gather",
    detail:
      "Permission-gated public sources → 1,000 Groq-coded Wave 2 items + 30 human-reviewed Wave 1 items for findings.",
  },
  {
    title: "Analyze",
    detail:
      "Server-side Groq drafts structured codes; observation stays separate from interpretation.",
  },
  {
    title: "Themes",
    detail:
      "Reviewed Wave 1 evidence clusters into themes and ranked opportunity hypotheses with counterevidence.",
  },
  {
    title: "Validate",
    detail:
      "Golden set n≈20, agreement by dimension, 2–3 corrected AI examples in the Evidence Log.",
  },
] as const;

export default function SlidePage() {
  return (
    <main className="page-shell max-w-3xl">
      <PageHeader
        title="One-slide workflow"
        lead="Deck-ready explanation of how the AI Discovery Engine gathers, analyzes, themes, and validates evidence."
        actions={
          <Link href="/walkthrough" className="btn-secondary">
            5-step tour
          </Link>
        }
      />

      <article className="surface-hero p-6 sm:p-8">
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--ink-muted)]">
          Urban Company · Part 1 · AI Discovery Engine
        </p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
          Public evidence → coded drafts → human review → research hypotheses
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-muted)]">
          Goal: surface provisional 90-day repeat-booking hypotheses tied to
          evidence IDs — without claiming prevalence or building the MVP.
        </p>

        <ol className="mt-8 grid gap-4 sm:grid-cols-2">
          {FLOW.map((step, i) => (
            <li key={step.title} className="rounded-2xl bg-[var(--surface-muted)] p-4">
              <p className="text-xs font-semibold text-[var(--accent-strong)]">
                {i + 1}. {step.title}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--foreground)]">
                {step.detail}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-8 border-t border-[var(--border)] pt-6 text-sm text-[var(--ink-muted)]">
          <p>
            <span className="font-medium text-[var(--foreground)]">Hosted:</span>{" "}
            Vercel production —{" "}
            <a
              href="https://web-delta-topaz-48.vercel.app"
              className="text-[var(--accent-strong)] underline-offset-2 hover:underline"
            >
              web-delta-topaz-48.vercel.app
            </a>
          </p>
          <p className="mt-2">
            <span className="font-medium text-[var(--foreground)]">
              Mentor path:
            </span>{" "}
            Home → Coverage → Evidence → Themes / Findings → Quality log → Brief
          </p>
          <p className="mt-2">
            <span className="font-medium text-[var(--foreground)]">Limits:</span>{" "}
            Public posts ≠ customers; AI drafts are not findings until review;
            Railway not required for Part 1.
          </p>
        </div>
      </article>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/brief" className="btn-primary">
          Opportunity brief
        </Link>
        <Link href="/evidence-log" className="btn-secondary">
          Evidence Log
        </Link>
      </div>
    </main>
  );
}
