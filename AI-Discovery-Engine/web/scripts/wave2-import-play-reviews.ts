/**
 * Import Wave 2 public Play reviews into evidence schema, heuristic-code them,
 * merge with Wave 1 curated corpus, refresh seeds + source register.
 */
import { promises as fs } from "fs";
import path from "path";
import { applyCodingGuards } from "../src/lib/coding/guards";
import { heuristicCode } from "../src/lib/coding/heuristic";
import {
  CODING_PROMPT_VERSION,
  CODING_SCHEMA_VERSION,
} from "../src/lib/coding/schema";
import { redactPii } from "../src/lib/store/pii";
import { formatEvidenceId } from "../src/lib/store/ids";
import type { EvidenceItem, SourceRegisterEntry } from "../src/lib/types";

const root = path.join(process.cwd(), "..");
const wave1Dir = path.join(root, "data/wave1");
const wave2Dir = path.join(root, "data/wave2");
const webData = path.join(process.cwd(), "src/data");

type RawBundle = {
  reviews: Array<{
    id: string;
    date: string;
    score: number;
    text: string;
    url?: string;
  }>;
};

function scoreToSentiment(
  score: number,
): EvidenceItem["sentiment"] {
  if (score >= 4) return "positive";
  if (score === 3) return "mixed";
  if (score >= 1) return "negative";
  return "unknown";
}

function guessCategory(text: string): string {
  const t = text.toLowerCase();
  if (/ac |a\/c|air ?cond|refrigerat|washing machine|appliance/.test(t))
    return "ac_appliance";
  if (/plumb|tap|leak|pipe/.test(t)) return "plumbing";
  if (/electric|wiring|switch|geyser/.test(t)) return "electrician";
  if (/salon|haircut|spa|beauty|massage|wax/.test(t)) return "salon";
  if (/paint|carpenter|pest/.test(t)) return "home_repair";
  if (/clean|bathroom|sofa|kitchen|deep clean/.test(t)) return "home_cleaning";
  return "unknown";
}

function normalizeForDedup(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 180);
}

async function main() {
  const [rawJson, wave1Evidence, sources] = await Promise.all([
    fs.readFile(path.join(wave2Dir, "play-reviews.raw.json"), "utf8"),
    fs.readFile(path.join(wave1Dir, "evidence.wave1.reviewed.json"), "utf8"),
    fs.readFile(path.join(wave1Dir, "source-register.wave1.json"), "utf8"),
  ]);

  const raw = JSON.parse(rawJson) as RawBundle;
  const wave1 = JSON.parse(wave1Evidence) as EvidenceItem[];
  const sourceRegister = JSON.parse(sources) as SourceRegisterEntry[];

  const wave1Fingerprints = new Set(
    wave1.map((e) => normalizeForDedup(e.content_excerpt)),
  );

  const collectedAt = new Date().toISOString();
  const wave2Items: EvidenceItem[] = [];
  let seq = wave1.reduce((max, e) => {
    const n = Number(e.evidence_id.replace("EV-", ""));
    return Number.isFinite(n) && n > max ? n : max;
  }, 0);
  let skippedDup = 0;
  let skippedShort = 0;

  for (const r of raw.reviews) {
    const excerpt = (r.text || "").trim();
    if (excerpt.length < 12) {
      skippedShort += 1;
      continue;
    }
    const fp = normalizeForDedup(excerpt);
    if (wave1Fingerprints.has(fp)) {
      skippedDup += 1;
      continue;
    }
    wave1Fingerprints.add(fp);

    seq += 1;
    const evidence_id = formatEvidenceId(seq);
    const redacted = redactPii(excerpt);
    const published =
      r.date && !Number.isNaN(Date.parse(r.date))
        ? new Date(r.date).toISOString()
        : null;

    let item: EvidenceItem = {
      evidence_id,
      source_id: "SRC-APP-ANDROID",
      source_locator:
        r.url ||
        `https://play.google.com/store/apps/details?id=com.urbanclap.urbanclap&reviewId=${encodeURIComponent(r.id)}`,
      published_at: published,
      collected_at: collectedAt,
      access_method: "other_permitted",
      content_excerpt: redacted.text.slice(0, 1200),
      excerpt_is_translation_or_paraphrase: false,
      service_category: guessCategory(redacted.text),
      city: "unknown",
      household_context: "unknown",
      discovery_channel: "unknown",
      booking_or_repeat_status: "not_stated",
      journey_moment: "unknown",
      codes: [],
      sentiment: scoreToSentiment(r.score),
      review_status: "pending",
      duplicate_of: null,
      duplicate_disposition: null,
      ai_output: null,
      corrected_output: null,
      correction_reason: null,
      exclusion_or_correction_reason: null,
      codebook_version: "v0",
    };

    const draft = heuristicCode(item);
    const guarded = applyCodingGuards(item, draft);
    const stored = {
      schema_version: CODING_SCHEMA_VERSION,
      prompt_version: CODING_PROMPT_VERSION,
      codebook_version: "v0",
      provider: "heuristic",
      model: "heuristic_v1",
      coded_at: collectedAt,
      draft: guarded.draft,
      raw_text: JSON.stringify(guarded.draft),
      guard_notes: [
        ...guarded.notes,
        "wave2_bulk_play_public",
        `play_score:${r.score}`,
      ],
    };

    item = {
      ...item,
      journey_moment: guarded.draft.journey_moment,
      codes: guarded.draft.codes,
      sentiment: guarded.draft.sentiment,
      booking_or_repeat_status: guarded.draft.booking_or_repeat_status,
      service_category: guarded.draft.service_category,
      city: guarded.draft.city,
      household_context: guarded.draft.household_context,
      discovery_channel: guarded.draft.discovery_channel,
      review_status: "ai_draft",
      ai_output: JSON.stringify(stored),
      codebook_version: "v0",
    };

    wave2Items.push(item);
  }

  const merged = [...wave1, ...wave2Items];

  // Update Android source funnel
  const updatedSources = sourceRegister.map((s) => {
    if (s.source_id !== "SRC-APP-ANDROID") return s;
    const included = merged.filter(
      (e) =>
        e.source_id === "SRC-APP-ANDROID" && e.review_status !== "excluded",
    ).length;
    return {
      ...s,
      access_method: "other_permitted" as const,
      permission_notes:
        "Public Google Play listing via google-play-scraper adapter (Wave 2 bulk). No UC login.",
      query_or_selection_rule:
        "Public UC Android reviews with ≥20 chars of text; Wave 1 manual + Wave 2 bulk newest",
      found: Math.max(s.found, included + skippedShort + skippedDup),
      screened: included + skippedShort + skippedDup,
      included,
      excluded: skippedShort + skippedDup,
      exclusion_reasons: [
        ...new Set([
          ...s.exclusion_reasons,
          ...(skippedShort ? ["EX-TOO-SHORT"] : []),
          ...(skippedDup ? ["EX-DUP-WAVE1"] : []),
        ]),
      ],
    };
  });

  // Add Wave 2 meta source note entry? Keep single SRC-APP-ANDROID.

  await fs.mkdir(wave2Dir, { recursive: true });
  await fs.writeFile(
    path.join(wave2Dir, "evidence.wave2.play.json"),
    JSON.stringify(wave2Items, null, 2),
  );
  await fs.writeFile(
    path.join(wave2Dir, "import-summary.json"),
    JSON.stringify(
      {
        wave: "wave2",
        source: "SRC-APP-ANDROID",
        raw_fetched: raw.reviews.length,
        imported: wave2Items.length,
        skipped_short: skippedShort,
        skipped_dup_wave1: skippedDup,
        wave1_kept: wave1.length,
        total_corpus: merged.length,
        review_status_wave2: "ai_draft",
        note: "Wave 2 items are AI drafts (heuristic). Wave 1 curated reviewed/corrected items remain the synthesis pool until Wave 2 is reviewed.",
      },
      null,
      2,
    ),
  );

  await fs.writeFile(
    path.join(wave1Dir, "source-register.wave1.json"),
    JSON.stringify(updatedSources, null, 2),
  );
  // Combined corpus seed (wave1 reviewed + wave2 drafts)
  await fs.writeFile(
    path.join(wave2Dir, "evidence.combined.json"),
    JSON.stringify(merged, null, 2),
  );

  await fs.writeFile(
    path.join(webData, "evidence.json"),
    JSON.stringify(merged, null, 2),
  );
  await fs.writeFile(
    path.join(webData, "source-register.json"),
    JSON.stringify(updatedSources, null, 2),
  );

  // Clear ephemeral store so next boot reseeds
  for (const f of [
    path.join(process.cwd(), "data/store/evidence.json"),
    path.join(process.cwd(), "data/store/sources.json"),
    path.join(process.cwd(), "data/store/meta.json"),
  ]) {
    try {
      await fs.unlink(f);
    } catch {
      /* ok */
    }
  }

  console.log(
    JSON.stringify(
      {
        wave1: wave1.length,
        wave2_imported: wave2Items.length,
        total: merged.length,
        skipped_short: skippedShort,
        skipped_dup: skippedDup,
        meets_1500: merged.length >= 1500,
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
