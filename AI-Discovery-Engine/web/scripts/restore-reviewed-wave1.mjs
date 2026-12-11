/**
 * Merge Wave 1 human-reviewed/corrected items into the live Groq-1000 seed.
 * Synthesis only uses reviewed/corrected — without this merge, themes show 0 items.
 */
import fs from "fs";
import path from "path";

const root = process.cwd();
const storeDir = path.join(root, "data", "store");
const seedEvidencePath = path.join(root, "src", "data", "evidence.json");
const seedSourcesPath = path.join(root, "src", "data", "source-register.json");
const storeEvidencePath = path.join(storeDir, "evidence.json");
const storeSourcesPath = path.join(storeDir, "sources.json");
const archivePath = path.join(storeDir, "evidence.pre-groq-trim.json");
const metaPath = path.join(storeDir, "meta.json");

function loadJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function writeJson(p, data) {
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + "\n");
}

function recomputeSourceFunnels(sources, evidence) {
  return sources.map((source) => {
    const items = evidence.filter((e) => e.source_id === source.source_id);
    const included = items.filter((e) => e.review_status !== "excluded").length;
    const excluded = items.filter((e) => e.review_status === "excluded").length;
    const reviewed = items.filter((e) =>
      ["reviewed", "corrected"].includes(e.review_status),
    ).length;
    const groq = items.filter((e) => {
      try {
        return JSON.parse(e.ai_output || "{}").provider === "groq";
      } catch {
        return false;
      }
    }).length;
    return {
      ...source,
      found: items.length,
      screened: items.length,
      included,
      excluded,
      permission_notes: `${(source.permission_notes || "").split("| Wave")[0].trim()} | Live corpus: ${items.length} items (${reviewed} human-reviewed Wave 1 + ${groq} Groq drafts).`.trim(),
    };
  });
}

if (!fs.existsSync(archivePath)) {
  console.error("Missing archive:", archivePath);
  process.exit(1);
}

const archive = loadJson(archivePath);
const archiveItems = Array.isArray(archive) ? archive : archive.items;
const reviewed = archiveItems.filter((e) =>
  ["reviewed", "corrected"].includes(e.review_status),
);

const groqSeed = loadJson(seedEvidencePath);
const groqItems = Array.isArray(groqSeed) ? groqSeed : groqSeed.items;

const byId = new Map();
for (const item of groqItems) byId.set(item.evidence_id, item);
let replaced = 0;
let added = 0;
for (const item of reviewed) {
  if (byId.has(item.evidence_id)) {
    byId.set(item.evidence_id, item);
    replaced += 1;
  } else {
    byId.set(item.evidence_id, item);
    added += 1;
  }
}

const merged = [...byId.values()].sort((a, b) =>
  a.evidence_id.localeCompare(b.evidence_id),
);

const status = {};
for (const e of merged) {
  status[e.review_status] = (status[e.review_status] || 0) + 1;
}

const sourcesSeed = loadJson(seedSourcesPath);
const nextSources = recomputeSourceFunnels(sourcesSeed, merged);

writeJson(seedEvidencePath, merged);
writeJson(seedSourcesPath, nextSources);
writeJson(storeEvidencePath, merged);
writeJson(storeSourcesPath, nextSources);
writeJson(metaPath, {
  initialized_at: new Date().toISOString(),
  store_mode: "file",
  note: "Wave 2 Groq-1000 + Wave 1 human-reviewed (30) restored for synthesis",
  corpus: "wave2-groq-1000-plus-wave1-reviewed-30",
});

console.log(
  JSON.stringify(
    {
      event: "restore_reviewed_wave1",
      reviewed_from_archive: reviewed.length,
      groq_before: groqItems.length,
      merged: merged.length,
      added,
      replaced,
      by_status: status,
    },
    null,
    2,
  ),
);
