/**
 * Rebuild corpus with capped Android + multi-source Wave 2 fills.
 * Keeps Wave 1 curated reviewed/corrected items; new items are ai_draft.
 */
import { promises as fs } from "fs";
import path from "path";
import { applyCodingGuards } from "../src/lib/coding/guards";
import { heuristicCode } from "../src/lib/coding/heuristic";
import {
  CODING_PROMPT_VERSION,
  CODING_SCHEMA_VERSION,
} from "../src/lib/coding/schema";
import { formatEvidenceId } from "../src/lib/store/ids";
import { redactPii } from "../src/lib/store/pii";
import type { EvidenceItem, SourceRegisterEntry } from "../src/lib/types";

const root = path.join(process.cwd(), "..");
const wave1Dir = path.join(root, "data/wave1");
const wave2Dir = path.join(root, "data/wave2");
const webData = path.join(process.cwd(), "src/data");
const agentTools = path.join(
  process.env.USERPROFILE || "",
  ".cursor/projects/c-Users-Aryan-Desktop-UrbanCompany/agent-tools",
);

type Raw = {
  source_id: string;
  text: string;
  url: string;
  external_id?: string;
  score?: number | null;
  date?: string | null;
};

/** Soft caps — equal share across classes; scarce sources take all available. */
const SOFT_CAP: Record<string, number> = {
  "SRC-COMPLAINT": 320,
  "SRC-TRUSTPILOT": 320,
  "SRC-REDDIT": 320,
  "SRC-YOUTUBE": 320,
  "SRC-APP-ANDROID": 320,
  "SRC-APP-IOS": 320,
};
const TARGET_TOTAL = 1550;
const BALANCE_CLASSES = [
  "SRC-COMPLAINT",
  "SRC-TRUSTPILOT",
  "SRC-REDDIT",
  "SRC-YOUTUBE",
  "SRC-APP-ANDROID",
  "SRC-APP-IOS",
] as const;

function scoreToSentiment(score: number | null | undefined): EvidenceItem["sentiment"] {
  if (score == null) return "unknown";
  if (score >= 4) return "positive";
  if (score === 3) return "mixed";
  if (score >= 1) return "negative";
  return "unknown";
}

function guessCategory(text: string): string {
  const t = text.toLowerCase();
  if (/ac |a\/c|air ?cond|refrigerat|washing machine|appliance|inverter/.test(t))
    return "ac_appliance";
  if (/plumb|tap|leak|pipe|geyser/.test(t)) return "plumbing";
  if (/electric|wiring|switch/.test(t)) return "electrician";
  if (/salon|haircut|spa|beauty|massage|wax|pedicure|manicure/.test(t))
    return "salon";
  if (/paint|carpenter|pest/.test(t)) return "home_repair";
  if (/clean|bathroom|sofa|kitchen|deep clean/.test(t)) return "home_cleaning";
  return "unknown";
}

function fp(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 160);
}

function walkReddit(node: unknown, out: Raw[]) {
  if (!node) return;
  if (Array.isArray(node)) {
    node.forEach((n) => walkReddit(n, out));
    return;
  }
  const obj = node as Record<string, unknown>;
  const d = (obj.data || obj) as Record<string, unknown>;
  const body = String(d.body || "");
  const selftext = String(d.selftext || "");
  const title = String(d.title || "");
  const id = String(d.id || "");
  const permalink = String(d.permalink || "");
  if (
    body &&
    body !== "[deleted]" &&
    body !== "[removed]" &&
    body.length >= 40 &&
    /urban|clap|uc |book|service|ac |clean|local|technician|professional/i.test(
      body,
    )
  ) {
    out.push({
      source_id: "SRC-REDDIT",
      text: body.slice(0, 1200),
      url: permalink
        ? `https://www.reddit.com${permalink}`
        : `https://www.reddit.com/comments/${id}`,
      external_id: id,
    });
  }
  if (selftext && selftext !== "[removed]" && selftext.length >= 40) {
    out.push({
      source_id: "SRC-REDDIT",
      text: `${title}\n${selftext}`.slice(0, 1200),
      url: permalink
        ? `https://www.reddit.com${permalink}`
        : `https://www.reddit.com/comments/${id}`,
      external_id: `post-${id}`,
    });
  }
  if (d.replies) walkReddit(d.replies, out);
  if (d.children) walkReddit(d.children, out);
}

async function loadJsonSafe<T>(p: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(p, "utf8")) as T;
  } catch {
    return null;
  }
}

async function collectRaws(): Promise<Raw[]> {
  const raws: Raw[] = [];

  // Android from prior Play dump (cap later)
  const play = await loadJsonSafe<{
    reviews: Array<{ id: string; text: string; score?: number; date?: string; url?: string }>;
  }>(path.join(wave2Dir, "play-reviews.raw.json"));
  for (const r of play?.reviews || []) {
    if ((r.text || "").trim().length < 12) continue;
    raws.push({
      source_id: "SRC-APP-ANDROID",
      text: r.text,
      url:
        r.url ||
        `https://play.google.com/store/apps/details?id=com.urbanclap.urbanclap&reviewId=${encodeURIComponent(r.id)}`,
      external_id: r.id,
      score: r.score ?? null,
      date: r.date || null,
    });
  }

  // iOS
  const ios = await loadJsonSafe<{
    reviews: Array<{
      id: string | number;
      text?: string;
      score?: number;
      updated?: string;
      url?: string;
      country?: string;
    }>;
  }>(path.join(wave2Dir, "ios-reviews.raw.json"));
  const iosSorted = [
    ...(ios?.reviews || []).filter((r) => r.country === "in"),
    ...(ios?.reviews || []).filter((r) => r.country !== "in"),
  ];
  for (const r of iosSorted) {
    const text = String(r.text || "").trim();
    if (text.length < 12) continue;
    raws.push({
      source_id: "SRC-APP-IOS",
      text,
      url: r.url || "https://apps.apple.com/in/app/id1032480595",
      external_id: String(r.id),
      score: r.score ?? null,
      date: r.updated || null,
    });
  }

  // Mouthshut
  const ms = await loadJsonSafe<{
    reviews: Array<{ text: string; url?: string; page?: number }>;
  }>(path.join(wave2Dir, "mouthshut.browser.json"));
  for (const r of ms?.reviews || []) {
    raws.push({
      source_id: "SRC-COMPLAINT",
      text: r.text,
      url:
        r.url ||
        "https://www.mouthshut.com/product-reviews/urban-company-reviews-926055417",
      external_id: `ms-${fp(r.text).slice(0, 40)}`,
    });
  }

  // Trustpilot
  const tp = await loadJsonSafe<{
    reviews: Array<{ text: string; url?: string }>;
  }>(path.join(wave2Dir, "trustpilot.from-webfetch.json"));
  for (const r of tp?.reviews || []) {
    raws.push({
      source_id: "SRC-TRUSTPILOT",
      text: r.text,
      url: r.url || "https://www.trustpilot.com/review/urbanclap.com",
      external_id: `tp-${fp(r.text).slice(0, 40)}`,
    });
  }

  // YouTube
  const yt = await loadJsonSafe<{
    reviews: Array<{
      text: string;
      url?: string;
      external_id?: string;
      source_id?: string;
    }>;
  }>(path.join(wave2Dir, "youtube.piped.json"));
  for (const r of yt?.reviews || []) {
    raws.push({
      source_id: "SRC-YOUTUBE",
      text: r.text,
      url: r.url || "https://www.youtube.com/",
      external_id: r.external_id || `yt-${fp(r.text).slice(0, 40)}`,
    });
  }

  // Reddit via PullPush archive + thread dumps
  for (const name of ["reddit.pullpush.json", "reddit.threads.json"]) {
    const pp = await loadJsonSafe<{
      reviews: Array<{
        text: string;
        url?: string;
        external_id?: string;
        date?: string | null;
      }>;
    }>(path.join(wave2Dir, name));
    for (const r of pp?.reviews || []) {
      raws.push({
        source_id: "SRC-REDDIT",
        text: r.text,
        url: r.url || "https://www.reddit.com/",
        external_id: r.external_id || `rd-${fp(r.text).slice(0, 40)}`,
        date: r.date || null,
      });
    }
  }

  // Reddit from agent-tools dumps + sample
  const redditFiles = [
    path.join(wave2Dir, "reddit.sample.json"),
    ...(await fs.readdir(agentTools).catch(() => [] as string[]))
      .filter((f) => f.endsWith(".txt"))
      .map((f) => path.join(agentTools, f)),
  ];
  for (const file of redditFiles) {
    try {
      const text = await fs.readFile(file, "utf8");
      if (file.endsWith("reddit.sample.json")) {
        const j = JSON.parse(text) as {
          reviews: Array<{ text: string; permalink?: string; id?: string }>;
        };
        for (const r of j.reviews || []) {
          raws.push({
            source_id: "SRC-REDDIT",
            text: r.text,
            url: r.permalink
              ? `https://www.reddit.com${r.permalink}`
              : "https://www.reddit.com/",
            external_id: r.id || fp(r.text).slice(0, 40),
          });
        }
        continue;
      }
      if (!text.trimStart().startsWith("[") && !text.trimStart().startsWith("{"))
        continue;
      if (!/urban|clap|Urban Company/i.test(text.slice(0, 5000)) && !text.includes("urban_company") && !text.includes("Urbanclap") && !text.includes("Urban Company")) {
        // still try parse — many dumps are UC threads
      }
      const j = JSON.parse(text);
      const extracted: Raw[] = [];
      walkReddit(j, extracted);
      for (const r of extracted) raws.push(r);
    } catch {
      /* skip non-json */
    }
  }

  return raws;
}

function codeItem(
  item: EvidenceItem,
  collectedAt: string,
  tag: string,
): EvidenceItem {
  const draft = heuristicCode(item);
  const guarded = applyCodingGuards(item, draft);
  return {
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
    ai_output: JSON.stringify({
      schema_version: CODING_SCHEMA_VERSION,
      prompt_version: CODING_PROMPT_VERSION,
      codebook_version: "v0",
      provider: "heuristic",
      model: "heuristic_v1",
      coded_at: collectedAt,
      draft: guarded.draft,
      raw_text: JSON.stringify(guarded.draft),
      guard_notes: [...guarded.notes, tag],
    }),
    codebook_version: "v0",
  };
}

async function main() {
  const [wave1, sources, raws] = await Promise.all([
    fs
      .readFile(path.join(wave1Dir, "evidence.wave1.reviewed.json"), "utf8")
      .then((r) => JSON.parse(r) as EvidenceItem[]),
    fs
      .readFile(path.join(wave1Dir, "source-register.wave1.json"), "utf8")
      .then((r) => JSON.parse(r) as SourceRegisterEntry[]),
    collectRaws(),
  ]);

  const collectedAt = new Date().toISOString();
  const seen = new Set(wave1.map((e) => fp(e.content_excerpt)));
  const bySource: Record<string, Raw[]> = {};
  for (const r of raws) {
    const key = fp(r.text);
    if (seen.has(key) || r.text.trim().length < 12) continue;
    seen.add(key);
    (bySource[r.source_id] ||= []).push(r);
  }

  // Equal-share selection across source classes, then fill shortfall round-robin
  const selected: Raw[] = [];
  const taken: Record<string, number> = {};
  const budget = Math.max(0, TARGET_TOTAL - wave1.length);
  const equalShare = Math.floor(budget / BALANCE_CLASSES.length);

  for (const sourceId of BALANCE_CLASSES) {
    const pool = bySource[sourceId] || [];
    const n = Math.min(equalShare, SOFT_CAP[sourceId] || equalShare, pool.length);
    selected.push(...pool.slice(0, n));
    taken[sourceId] = n;
  }

  let short = TARGET_TOTAL - wave1.length - selected.length;
  while (short > 0) {
    let progressed = false;
    for (const sourceId of BALANCE_CLASSES) {
      if (short <= 0) break;
      const pool = bySource[sourceId] || [];
      const used = taken[sourceId] || 0;
      const cap = SOFT_CAP[sourceId] || pool.length;
      if (used >= cap || used >= pool.length) continue;
      selected.push(pool[used]);
      taken[sourceId] = used + 1;
      short -= 1;
      progressed = true;
    }
    if (!progressed) break;
  }

  let seq = wave1.reduce((m, e) => {
    const n = Number(e.evidence_id.replace("EV-", ""));
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);

  const wave2Items: EvidenceItem[] = [];
  for (const r of selected) {
    seq += 1;
    const evidence_id = formatEvidenceId(seq);
    const redacted = redactPii(r.text);
    let item: EvidenceItem = {
      evidence_id,
      source_id: r.source_id,
      source_locator: r.url,
      published_at:
        r.date && !Number.isNaN(Date.parse(r.date))
          ? new Date(r.date).toISOString()
          : null,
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
    wave2Items.push(codeItem(item, collectedAt, "wave2_balanced"));
  }

  const merged = [...wave1, ...wave2Items];

  // Refresh source register funnels
  const updatedSources = sources.map((s) => {
    const items = merged.filter((e) => e.source_id === s.source_id);
    const included = items.filter((e) => e.review_status !== "excluded").length;
    const notes =
      s.source_id === "SRC-APP-ANDROID"
        ? "Wave 2 balanced: capped Play bulk so other classes are comparable."
        : s.source_id === "SRC-APP-IOS"
          ? "Wave 2 balanced: App Store public reviews (IN preferred)."
          : s.source_id === "SRC-COMPLAINT"
            ? "Wave 2 balanced: Mouthshut public review pages via browser."
            : s.source_id === "SRC-TRUSTPILOT"
              ? "Wave 2 balanced: Trustpilot public pages via WebFetch."
              : s.source_id === "SRC-REDDIT"
                ? "Wave 2 balanced: public Reddit thread JSON via WebFetch."
                : s.source_id === "SRC-YOUTUBE"
                  ? "Wave 2 balanced: YouTube comments via Piped public API."
                  : s.permission_notes;
    return {
      ...s,
      permission_notes: notes,
      access_method:
        s.source_id === "SRC-SOCIAL" ? s.access_method : ("other_permitted" as const),
      found: Math.max(s.found, included),
      screened: Math.max(s.screened, included),
      included,
      excluded: s.excluded,
    };
  });

  const dist: Record<string, number> = {};
  for (const e of merged) dist[e.source_id] = (dist[e.source_id] || 0) + 1;

  await fs.mkdir(wave2Dir, { recursive: true });
  await fs.writeFile(
    path.join(wave2Dir, "evidence.balanced.json"),
    JSON.stringify(merged, null, 2),
  );
  await fs.writeFile(
    path.join(wave2Dir, "balance-summary.json"),
    JSON.stringify(
      {
        total: merged.length,
        wave1: wave1.length,
        wave2: wave2Items.length,
        by_source: dist,
        soft_caps: SOFT_CAP,
        target_total: TARGET_TOTAL,
        available_before_cap: Object.fromEntries(
          Object.keys(SOFT_CAP).map((k) => [k, (bySource[k] || []).length]),
        ),
        note: "Non-app sources maximized; Android/iOS fill remainder evenly. Synthesis still Wave 1 reviewed/corrected until Wave 2 reviewed.",
      },
      null,
      2,
    ),
  );
  await fs.writeFile(
    path.join(wave1Dir, "source-register.wave1.json"),
    JSON.stringify(updatedSources, null, 2),
  );
  await fs.writeFile(
    path.join(webData, "evidence.json"),
    JSON.stringify(merged, null, 2),
  );
  await fs.writeFile(
    path.join(webData, "source-register.json"),
    JSON.stringify(updatedSources, null, 2),
  );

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
        total: merged.length,
        by_source: dist,
        available_before_cap: Object.fromEntries(
          Object.keys(SOFT_CAP).map((k) => [k, (bySource[k] || []).length]),
        ),
        meets_1500: merged.length >= 1500,
      },
      null,
      2,
    ),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
