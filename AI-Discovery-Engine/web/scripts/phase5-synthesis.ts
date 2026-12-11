import { promises as fs } from "fs";
import path from "path";
import { buildSynthesis } from "../src/lib/synthesis/build";
import { listEvidence, listSources } from "../src/lib/store/repository";

async function main() {
  const [evidence, sources] = await Promise.all([
    listEvidence(),
    listSources(),
  ]);
  const snap = buildSynthesis(evidence, sources, "v1");

  const outDir = path.join(process.cwd(), "../data/wave1");
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(
    path.join(outDir, "synthesis.wave1.json"),
    JSON.stringify(snap, null, 2),
  );
  await fs.writeFile(
    path.join(outDir, "opportunity-brief.wave1.json"),
    JSON.stringify(snap.brief, null, 2),
  );
  await fs.writeFile(
    path.join(process.cwd(), "src/data/synthesis.json"),
    JSON.stringify(snap, null, 2),
  );

  console.log(
    JSON.stringify(
      {
        themes: snap.themes.map((t) => ({
          id: t.theme_id,
          n: t.public_item_count,
        })),
        opportunities: snap.opportunities.map((o) => ({
          id: o.opportunity_id,
          rank: o.priority_rank,
          score: o.rubric_scores.total,
          n: o.evidence_footprint.public_item_count,
        })),
        ready: snap.excluded_ai_drafts === 0,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
