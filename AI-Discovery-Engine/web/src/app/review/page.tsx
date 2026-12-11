import { MentorReadonlyBanner } from "@/components/MentorReadonlyBanner";
import { PageHeader } from "@/components/PageHeader";
import { ReviewPanel } from "@/components/ReviewPanel";
import codebookV1 from "@/data/codebook.v1.json";
import { getReviewSummary } from "@/lib/review/apply";
import { listEvidence, listSources } from "@/lib/store/repository";
import type { Codebook } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const [evidence, sources, summary] = await Promise.all([
    listEvidence(),
    listSources(),
    getReviewSummary(),
  ]);

  const codebook = codebookV1 as Codebook;
  const codebookCodes = codebook.dimensions.flatMap((d) =>
    d.codes.map((c) => c.code),
  );

  return (
    <main className="page-shell">
      <PageHeader
        title="Review"
        lead={`Approve, fix, or exclude AI drafts. Corrections go into the quality log. Codebook ${codebook.version}.`}
      />
      <MentorReadonlyBanner />
      <ReviewPanel
        initialItems={evidence}
        sources={sources.map((s) => s.source_id)}
        initialSummary={summary}
        codebookCodes={codebookCodes}
      />
    </main>
  );
}
