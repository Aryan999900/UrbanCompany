/**
 * Wave 2 balanced collection — public sources only (no UC login).
 * Targets roughly even customer-voice volume across Android / iOS / Reddit /
 * complaint forums / YouTube, then caps Android to avoid Play dominance.
 */
import { promises as fs } from "fs";
import path from "path";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const gplayMod = require("google-play-scraper");
const gplay = gplayMod.default ?? gplayMod;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const appStore = require("app-store-scraper");

const outDir = path.join(process.cwd(), "../data/wave2");
const IOS_ID = "1032480595";
const PLAY_ID = "com.urbanclap.urbanclap";

type RawItem = {
  source_id: string;
  external_id: string;
  text: string;
  score?: number | null;
  date?: string | null;
  url: string;
  meta?: Record<string, unknown>;
};

async function sleep(ms: number) {
  await new Promise((r) => setTimeout(r, ms));
}

async function fetchPlay(limit: number): Promise<RawItem[]> {
  const items: RawItem[] = [];
  const seen = new Set<string>();
  let token: string | undefined;
  let pages = 0;
  while (items.length < limit && pages < 25) {
    pages += 1;
    const res = await gplay.reviews({
      appId: PLAY_ID,
      lang: "en",
      country: "in",
      sort: gplay.sort.NEWEST,
      num: 150,
      paginate: true,
      nextPaginationToken: token,
    });
    for (const r of res.data || []) {
      const id = String(r.id || "");
      const text = String(r.text || "").trim();
      if (!id || seen.has(id) || text.length < 12) continue;
      seen.add(id);
      items.push({
        source_id: "SRC-APP-ANDROID",
        external_id: id,
        text,
        score: r.score ?? null,
        date: r.date || null,
        url:
          r.url ||
          `https://play.google.com/store/apps/details?id=${PLAY_ID}&reviewId=${encodeURIComponent(id)}`,
        meta: { sort: "NEWEST", country: "in" },
      });
      if (items.length >= limit) break;
    }
    token = res.nextPaginationToken;
    console.log(`play p${pages} total=${items.length}`);
    if (!token) break;
    await sleep(250);
  }
  return items;
}

async function fetchIosIndia(limit: number): Promise<RawItem[]> {
  // Prefer already-fetched multi-country file if present, filter to IN first.
  const cachedPath = path.join(outDir, "ios-reviews.raw.json");
  try {
    const raw = JSON.parse(await fs.readFile(cachedPath, "utf8")) as {
      reviews: Array<{
        id: string | number;
        text?: string;
        score?: number;
        updated?: string;
        url?: string;
        country?: string;
      }>;
    };
    const inFirst = [
      ...raw.reviews.filter((r) => r.country === "in"),
      ...raw.reviews.filter((r) => r.country !== "in"),
    ];
    const items: RawItem[] = [];
    const seen = new Set<string>();
    for (const r of inFirst) {
      const id = String(r.id);
      const text = String(r.text || "").trim();
      if (!id || seen.has(id) || text.length < 12) continue;
      seen.add(id);
      items.push({
        source_id: "SRC-APP-IOS",
        external_id: id,
        text,
        score: r.score ?? null,
        date: r.updated || null,
        url: r.url || `https://apps.apple.com/in/app/id${IOS_ID}`,
        meta: { country: r.country || "unknown" },
      });
      if (items.length >= limit) break;
    }
    console.log(`ios from cache=${items.length}`);
    return items;
  } catch {
    /* fetch live */
  }

  const items: RawItem[] = [];
  const seen = new Set<string>();
  for (const sort of [appStore.sort.RECENT, appStore.sort.HELPFUL]) {
    for (let page = 1; page <= 10 && items.length < limit; page++) {
      const batch = await appStore.reviews({
        id: IOS_ID,
        country: "in",
        page,
        sort,
      });
      for (const r of batch) {
        const id = String(r.id);
        const text = String(r.text || "").trim();
        if (!id || seen.has(id) || text.length < 12) continue;
        seen.add(id);
        items.push({
          source_id: "SRC-APP-IOS",
          external_id: id,
          text,
          score: r.score ?? null,
          date: r.updated || null,
          url: r.url || `https://apps.apple.com/in/app/id${IOS_ID}`,
          meta: { country: "in", sort },
        });
        if (items.length >= limit) break;
      }
      console.log(`ios sort=${sort} p${page} total=${items.length}`);
      if (!batch.length) break;
    }
  }
  return items;
}

function unescapeJson(s: string): string {
  return s
    .replace(/\\"/g, '"')
    .replace(/\\n/g, " ")
    .replace(/\\u003c/gi, "<")
    .replace(/\\u003e/gi, ">")
    .replace(/\\u0026/gi, "&")
    .replace(/\\t/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchMouthshut(limit: number): Promise<RawItem[]> {
  const items: RawItem[] = [];
  const seen = new Set<string>();
  // Public listing pages — Mouthshut paginates with page numbers.
  for (let page = 1; page <= 40 && items.length < limit; page++) {
    const url =
      page === 1
        ? "https://www.mouthshut.com/product-reviews/urban-company-reviews-926055417"
        : `https://www.mouthshut.com/product-reviews/urban-company-reviews-926055417-page-${page}`;
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
          Accept: "text/html",
        },
      });
      if (!res.ok) {
        console.log(`mouthshut p${page} status=${res.status}`);
        if (res.status === 404) break;
        await sleep(1000);
        continue;
      }
      const html = await res.text();
      const bodies = [
        ...html.matchAll(/"reviewBody"\s*:\s*"((?:\\.|[^"\\])*)"/g),
      ].map((m) => unescapeJson(m[1]));
      const names = [
        ...html.matchAll(/"name"\s*:\s*"((?:\\.|[^"\\])*)"/g),
      ].map((m) => unescapeJson(m[1]));
      // Prefer review bodies; fall back to review cards in HTML
      let added = 0;
      for (let i = 0; i < bodies.length; i++) {
        const text = bodies[i];
        if (text.length < 20) continue;
        const id = `ms-${page}-${i}-${text.slice(0, 24)}`;
        if (seen.has(id)) continue;
        seen.add(id);
        items.push({
          source_id: "SRC-COMPLAINT",
          external_id: id,
          text: text.slice(0, 1200),
          score: null,
          date: null,
          url,
          meta: { page, title: names[i] || null },
        });
        added += 1;
        if (items.length >= limit) break;
      }

      // Alternate parse: review-text blocks
      if (added === 0) {
        const blocks = [
          ...html.matchAll(
            /<div[^>]*class="[^"]*review[^"]*"[^>]*>([\s\S]*?)<\/div>/gi,
          ),
        ];
        for (const b of blocks) {
          const text = b[1]
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          if (text.length < 40 || text.length > 2000) continue;
          if (!/urban|uc |company|service|book/i.test(text)) continue;
          const id = `ms-html-${page}-${text.slice(0, 32)}`;
          if (seen.has(id)) continue;
          seen.add(id);
          items.push({
            source_id: "SRC-COMPLAINT",
            external_id: id,
            text: text.slice(0, 1200),
            score: null,
            date: null,
            url,
            meta: { page, parse: "html_block" },
          });
          added += 1;
          if (items.length >= limit) break;
        }
      }

      console.log(
        `mouthshut p${page} bodies=${bodies.length} added=${added} total=${items.length}`,
      );
      if (bodies.length === 0 && added === 0 && page > 3) break;
      await sleep(400);
    } catch (err) {
      console.log(`mouthshut p${page} err`, err);
      await sleep(1000);
    }
  }
  return items;
}

async function fetchTrustpilot(limit: number): Promise<RawItem[]> {
  const items: RawItem[] = [];
  const seen = new Set<string>();
  // Public Trustpilot pages for Urban Company (India / global listing)
  const bases = [
    "https://www.trustpilot.com/review/www.urbancompany.com",
    "https://www.trustpilot.com/review/urbancompany.com",
  ];
  for (const base of bases) {
    for (let page = 1; page <= 20 && items.length < limit; page++) {
      const url = page === 1 ? base : `${base}?page=${page}`;
      try {
        const res = await fetch(url, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
            Accept: "text/html",
          },
        });
        if (!res.ok) {
          console.log(`trustpilot ${page} ${res.status}`);
          if (res.status === 404) break;
          continue;
        }
        const html = await res.text();
        const bodies = [
          ...html.matchAll(/"reviewBody"\s*:\s*"((?:\\.|[^"\\])*)"/g),
        ].map((m) => unescapeJson(m[1]));
        let added = 0;
        for (let i = 0; i < bodies.length; i++) {
          const text = bodies[i];
          if (text.length < 20) continue;
          const id = `tp-${base}-${page}-${i}-${text.slice(0, 20)}`;
          if (seen.has(id)) continue;
          seen.add(id);
          items.push({
            source_id: "SRC-TRUSTPILOT",
            external_id: id,
            text: text.slice(0, 1200),
            score: null,
            date: null,
            url,
            meta: { page, base },
          });
          added += 1;
          if (items.length >= limit) break;
        }
        console.log(
          `trustpilot ${base} p${page} bodies=${bodies.length} added=${added} total=${items.length}`,
        );
        if (bodies.length === 0 && page > 2) break;
        await sleep(400);
      } catch (err) {
        console.log("trustpilot err", err);
      }
    }
  }
  return items;
}

async function fetchRedditProxy(limit: number): Promise<RawItem[]> {
  const items: RawItem[] = [];
  const seen = new Set<string>();
  // Public Reddit JSON via multiple query variants; may 403 — best effort.
  const queries = [
    "Urban%20Company",
    "UrbanClap",
    "urban%20company%20cleaning",
    "urban%20company%20AC",
    "urban%20company%20plumber",
  ];
  const subs = ["india", "bangalore", "mumbai", "delhi", "hyderabad", "Pune"];
  const headers = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    Accept: "application/json,text/html",
  };

  for (const q of queries) {
    if (items.length >= limit) break;
    for (const sub of ["", ...subs]) {
      if (items.length >= limit) break;
      const url = sub
        ? `https://www.reddit.com/r/${sub}/search.json?q=${q}&restrict_sr=1&sort=new&limit=100&t=all`
        : `https://www.reddit.com/search.json?q=${q}&sort=new&limit=100&t=all`;
      try {
        const res = await fetch(url, { headers });
        if (!res.ok) {
          console.log(`reddit ${sub || "all"} ${q} status=${res.status}`);
          continue;
        }
        const ctype = res.headers.get("content-type") || "";
        if (!ctype.includes("json")) {
          console.log(`reddit ${sub || "all"} non-json`);
          continue;
        }
        const json = (await res.json()) as {
          data?: { children?: Array<{ data: Record<string, unknown> }> };
        };
        let added = 0;
        for (const child of json.data?.children || []) {
          const d = child.data;
          const id = String(d.id || "");
          const title = String(d.title || "");
          const selftext = String(d.selftext || "");
          const body = String(d.body || "");
          const text = [title, selftext || body].filter(Boolean).join("\n").trim();
          if (!id || seen.has(id) || text.length < 20) continue;
          if (
            !/urban\s*company|urbanclap|\buc\b/i.test(text) &&
            !/home\s*servic|cleaner|ac service|plumber/i.test(text)
          ) {
            continue;
          }
          seen.add(id);
          const permalink = String(d.permalink || "");
          items.push({
            source_id: "SRC-REDDIT",
            external_id: id,
            text: text.slice(0, 1200),
            score: typeof d.score === "number" ? d.score : null,
            date: d.created_utc
              ? new Date(Number(d.created_utc) * 1000).toISOString()
              : null,
            url: permalink
              ? `https://www.reddit.com${permalink}`
              : `https://www.reddit.com/comments/${id}`,
            meta: { sub: sub || "search", q },
          });
          added += 1;
          if (items.length >= limit) break;
        }
        console.log(
          `reddit ${sub || "all"} q=${decodeURIComponent(q)} added=${added} total=${items.length}`,
        );
        await sleep(500);
      } catch (err) {
        console.log("reddit err", err);
      }
    }
  }
  return items;
}

async function fetchYoutubeComments(limit: number): Promise<RawItem[]> {
  // Without API key, use public Invidious / Piped instances for video comments
  // on known UC-related video IDs from Wave 1 + search via Piped.
  const items: RawItem[] = [];
  const seen = new Set<string>();
  const piped = "https://pipedapi.kavin.rocks";
  const searches = [
    "Urban Company review",
    "Urban Company AC service",
    "Urban Company cleaning review India",
    "UrbanClap experience",
  ];

  for (const q of searches) {
    if (items.length >= limit) break;
    try {
      const searchRes = await fetch(
        `${piped}/search?q=${encodeURIComponent(q)}&filter=videos`,
        {
          headers: { Accept: "application/json" },
        },
      );
      if (!searchRes.ok) {
        console.log(`piped search ${searchRes.status}`);
        continue;
      }
      const results = (await searchRes.json()) as Array<{
        url?: string;
        title?: string;
      }>;
      const videoIds = (results || [])
        .map((r) => {
          const m = String(r.url || "").match(/v=([\w-]+)|\/watch\?v=([\w-]+)|\/([\w-]{11})$/);
          return m?.[1] || m?.[2] || m?.[3] || "";
        })
        .filter(Boolean)
        .slice(0, 8);

      for (const vid of videoIds) {
        if (items.length >= limit) break;
        try {
          const cRes = await fetch(`${piped}/comments/${vid}`, {
            headers: { Accept: "application/json" },
          });
          if (!cRes.ok) continue;
          const cJson = (await cRes.json()) as {
            comments?: Array<{
              commentId?: string;
              commentText?: string;
              commentedTime?: string;
            }>;
          };
          let added = 0;
          for (const c of cJson.comments || []) {
            const text = String(c.commentText || "").trim();
            const id = String(c.commentId || `${vid}-${text.slice(0, 20)}`);
            if (!text || text.length < 20 || seen.has(id)) continue;
            seen.add(id);
            items.push({
              source_id: "SRC-YOUTUBE",
              external_id: id,
              text: text.slice(0, 1200),
              score: null,
              date: null,
              url: `https://www.youtube.com/watch?v=${vid}&lc=${encodeURIComponent(id)}`,
              meta: { videoId: vid, q },
            });
            added += 1;
            if (items.length >= limit) break;
          }
          console.log(`youtube ${vid} added=${added} total=${items.length}`);
          await sleep(300);
        } catch {
          /* next video */
        }
      }
    } catch (err) {
      console.log("piped err", err);
    }
  }
  return items;
}

async function main() {
  await fs.mkdir(outDir, { recursive: true });

  // Per-source targets for ~1600 customer-voice items (company kept tiny).
  const TARGETS = {
    android: 320,
    ios: 320,
    reddit: 320,
    complaint: 320, // Mouthshut
    trustpilot: 200,
    youtube: 160,
  };

  console.log("=== Fetching balanced Wave 2 sources ===");
  const [android, ios, reddit, mouthshut, trustpilot, youtube] =
    await Promise.all([
      fetchPlay(TARGETS.android),
      fetchIosIndia(TARGETS.ios),
      fetchRedditProxy(TARGETS.reddit),
      fetchMouthshut(TARGETS.complaint),
      fetchTrustpilot(TARGETS.trustpilot),
      fetchYoutubeComments(TARGETS.youtube),
    ]);

  const bundle = {
    collected_at: new Date().toISOString(),
    targets: TARGETS,
    counts: {
      android: android.length,
      ios: ios.length,
      reddit: reddit.length,
      mouthshut: mouthshut.length,
      trustpilot: trustpilot.length,
      youtube: youtube.length,
    },
    items: [...android, ...ios, ...reddit, ...mouthshut, ...trustpilot, ...youtube],
  };

  await fs.writeFile(
    path.join(outDir, "balanced-raw.json"),
    JSON.stringify(bundle, null, 2),
  );
  console.log("Wrote balanced-raw.json", bundle.counts, "total", bundle.items.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
