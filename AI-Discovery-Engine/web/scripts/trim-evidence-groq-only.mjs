/**
 * Keep only Groq-coded evidence in the live store (CODING_STOP_AT target).
 * Archives non-Groq rows and recomputes source funnels for the website.
 */
import fs from "fs";
import path from "path";

const storeDir = path.join(process.cwd(), "data", "store");
const evidencePath = path.join(storeDir, "evidence.json");
const sourcesPath = path.join(storeDir, "sources.json");
const backupPath = path.join(storeDir, "evidence.pre-groq-trim.json");
const archivePath = path.join(storeDir, "evidence.heuristic-archive.json");

function providerOf(item) {
  try {
    return JSON.parse(item.ai_output || "{}").provider ?? null;
  } catch {
    return null;
  }
}

function recomputeSourceFunnels(sources, evidence) {
  return sources.map((source) => {
    const items = evidence.filter((e) => e.source_id === source.source_id);
    const included = items.filter((e) => e.review_status !== "excluded").length;
    const excluded = items.filter((e) => e.review_status === "excluded").length;
    return {
      ...source,
      // Live website corpus = Groq-coded set only
      found: items.length,
      screened: items.length,
      included,
      excluded,
      permission_notes: `${source.permission_notes || ""} | Wave 2 site corpus: Groq-coded only (${items.length} items).`.trim(),
    };
  });
}

const raw = fs.readFileSync(evidencePath, "utf8");
const all = JSON.parse(raw);
const groq = [];
const dropped = [];
for (const item of all) {
  if (providerOf(item) === "groq") groq.push(item);
  else dropped.push(item);
}

console.log(
  JSON.stringify({
    event: "trim_plan",
    before: all.length,
    keep_groq: groq.length,
    archive: dropped.length,
  }),
);

if (groq.length < 900) {
  console.error("Abort: unexpected Groq count", groq.length);
  process.exit(1);
}

if (!fs.existsSync(backupPath)) {
  fs.writeFileSync(backupPath, raw);
  console.log(JSON.stringify({ event: "backup", path: backupPath }));
}

fs.writeFileSync(archivePath, JSON.stringify(dropped, null, 2));
fs.writeFileSync(evidencePath, JSON.stringify(groq, null, 2));

const sources = JSON.parse(fs.readFileSync(sourcesPath, "utf8"));
const nextSources = recomputeSourceFunnels(sources, groq);
fs.writeFileSync(sourcesPath, JSON.stringify(nextSources, null, 2));

const bySource = {};
for (const item of groq) {
  bySource[item.source_id] = (bySource[item.source_id] || 0) + 1;
}

console.log(
  JSON.stringify({
    event: "trim_done",
    evidence: groq.length,
    archived: dropped.length,
    by_source: bySource,
    archive_path: archivePath,
  }),
);
