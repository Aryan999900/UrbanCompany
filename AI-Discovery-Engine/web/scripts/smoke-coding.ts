import { promises as fs } from "fs";
import path from "path";
import { getCodingStatus, runCodingBatch } from "../src/lib/coding/run";
import { listEvidence } from "../src/lib/store/repository";

async function main() {
  let guard = 0;
  while (guard < 25) {
    const pending = (await listEvidence()).filter(
      (e) =>
        e.review_status !== "excluded" &&
        (e.review_status === "pending" || !e.ai_output),
    );
    if (pending.length === 0) break;
    const report = await runCodingBatch({
      limit: 5,
      force: true,
      evidence_ids: pending.slice(0, 5).map((e) => e.evidence_id),
    });
    console.log(
      `chunk ${guard}: coded=${report.coded} failed=${report.failed} provider=${report.provider}`,
    );
    if (report.coded === 0) break;
    guard += 1;
  }

  const items = await listEvidence();
  const status = getCodingStatus(items);
  console.log(JSON.stringify(status, null, 2));

  await fs.writeFile(
    path.join(process.cwd(), "src/data/evidence.json"),
    JSON.stringify(items, null, 2),
  );
  await fs.writeFile(
    path.join(process.cwd(), "../data/wave1/evidence.wave1.coded.json"),
    JSON.stringify(items, null, 2),
  );
  console.log(
    "persisted",
    items.filter((i) => i.review_status === "ai_draft").length,
    "ai_draft items",
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
