import Link from "next/link";
import { ImportForm } from "@/components/ImportForm";
import { MentorReadonlyBanner } from "@/components/MentorReadonlyBanner";
import { PageHeader } from "@/components/PageHeader";
import { listSources } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export default async function ImportPage() {
  const sources = await listSources();

  return (
    <main className="page-shell">
      <PageHeader
        title="Import evidence"
        lead="Add public excerpts by hand. Each item gets an EV-#### ID. Duplicates are flagged. PII is redacted on save."
        actions={
          <Link href="/evidence" className="btn-secondary">
            Back to evidence
          </Link>
        }
      />
      <MentorReadonlyBanner />
      <ImportForm
        sources={sources.map((s) => ({
          source_id: s.source_id,
          platform: s.platform,
        }))}
      />
    </main>
  );
}
