import { CodingPanel } from "@/components/CodingPanel";
import { MentorReadonlyBanner } from "@/components/MentorReadonlyBanner";
import { PageHeader } from "@/components/PageHeader";
import { getCodingStatus } from "@/lib/coding/run";
import { listEvidence } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export default async function CodingPage() {
  const evidence = await listEvidence();
  const status = getCodingStatus(evidence);

  return (
    <main className="page-shell">
      <PageHeader
        title="Coding"
        lead="AI writes draft labels. Observation stays separate from interpretation. Nothing is final until Review."
      />
      <MentorReadonlyBanner />
      <CodingPanel initialStatus={status} />
    </main>
  );
}
