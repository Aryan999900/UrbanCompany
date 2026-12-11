import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    n: 1,
    title: "See the corpus",
    body: "Home shows ~1,030 public items (1,000 Groq drafts + 30 human-reviewed). Counts are public posts — not customers.",
    href: "/",
    cta: "Open Home",
  },
  {
    n: 2,
    title: "Open coverage",
    body: "Check which sources passed the permission gate and how the Wave 2 mix is capped across classes.",
    href: "/coverage",
    cta: "Open Coverage",
  },
  {
    n: 3,
    title: "Browse evidence",
    body: "Search and filter items with provenance. AI drafts stay labeled until human review.",
    href: "/evidence",
    cta: "Open Evidence",
  },
  {
    n: 4,
    title: "Read themes → opportunities",
    body: "Themes group similar comments. Opportunities rank follow-up research ideas with bias notes and counterevidence.",
    href: "/themes",
    cta: "Open Themes",
  },
  {
    n: 5,
    title: "Audit quality + handoff",
    body: "Evidence Log has the golden set and AI corrections. Brief hands off hypotheses to Parts 2–3 (metrics + interviews).",
    href: "/evidence-log",
    cta: "Open Quality log",
  },
] as const;

export default function WalkthroughPage() {
  return (
    <main className="page-shell max-w-3xl">
      <PageHeader
        title="Mentor walkthrough"
        lead="Five steps to audit the Part 1 discovery engine on production."
        actions={
          <Link href="/slide" className="btn-secondary">
            One-slide view
          </Link>
        }
      />

      <ol className="space-y-4">
        {STEPS.map((step) => (
          <li key={step.n} className="surface flex gap-4 p-5 sm:p-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-sm font-semibold text-[var(--accent-strong)]">
              {step.n}
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold tracking-tight">{step.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                {step.body}
              </p>
              <Link href={step.href} className="btn-primary mt-4">
                {step.cta}
              </Link>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-8 text-sm text-[var(--ink-muted)]">
        Hosted on Vercel only for Part 1. Production writes (import, coding,
        review) stay locked for public mentor links.
      </p>
    </main>
  );
}
