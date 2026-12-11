/**
 * Expand Reddit via public thread .json endpoints (WebFetch-friendly URLs).
 * Writes data/wave2/reddit.threads.json
 */
import { promises as fs } from "fs";
import path from "path";

const out = path.join(process.cwd(), "../data/wave2/reddit.threads.json");
const TARGET = 400;

const THREADS = [
  "https://www.reddit.com/r/bangalore/comments/1cojgqy/does_anyone_use_urban_company_here/",
  "https://www.reddit.com/r/mumbai/comments/1lllyh7/whats_the_biggest_issue_youve_faced_using_apps/",
  "https://www.reddit.com/r/gurgaon/comments/1uo1lg4/platform_fee_getting_out_of_hand/",
  "https://www.reddit.com/r/chennaicity/comments/1lxv1ky/urban_company_bathroom_intense_cleaning/",
  "https://www.reddit.com/r/chennaicity/comments/1wutlrh/do_not_book_urban_company_bathroom_cleaning/",
  "https://www.reddit.com/r/Indiashopping/comments/1t9xs7g/urbancompany_is_running_a_huge_scam/",
  "https://www.reddit.com/r/bangalore/comments/1h8c8s7/urban_company_scam/",
  "https://www.reddit.com/r/IsThisAScamIndia/comments/1uzwip3/never_buying_from_urban_company_again_6_days/",
  "https://www.reddit.com/r/HonestBuyerReviews/comments/1uxd9af/urban_companys_ac_repair_dont_ever_try/",
  "https://www.reddit.com/r/bangalore/comments/1tfwm6n/urban_company_pcb_fraud/",
  "https://www.reddit.com/r/delhi/comments/1c8xqkz/",
  "https://www.reddit.com/r/india/comments/urbanclap/",
  "https://www.reddit.com/r/bangalore/comments/15xqy0n/",
  "https://www.reddit.com/r/mumbai/comments/16abcde/",
];

// Extra known / discoverable thread IDs (filled as we find them)
const EXTRA = [
  "https://www.reddit.com/r/bangalore/comments/14kq8xq/urban_company/",
  "https://www.reddit.com/r/hyderabad/comments/1a1urban/",
];

type Item = {
  source_id: "SRC-REDDIT";
  external_id: string;
  text: string;
  url: string;
  date: string | null;
};

function walk(node: unknown, outItems: Item[], threadUrl: string) {
  if (!node) return;
  if (Array.isArray(node)) {
    node.forEach((n) => walk(n, outItems, threadUrl));
    return;
  }
  const obj = node as Record<string, unknown>;
  const d = (obj.data || obj) as Record<string, unknown>;
  const body = String(d.body || "");
  const selftext = String(d.selftext || "");
  const title = String(d.title || "");
  const id = String(d.id || "");
  const permalink = String(d.permalink || "");
  const created = d.created_utc ? Number(d.created_utc) : null;

  const push = (text: string, ext: string) => {
    const t = text.replace(/\s+/g, " ").trim();
    if (t.length < 40) return;
    if (t === "[deleted]" || t === "[removed]") return;
    outItems.push({
      source_id: "SRC-REDDIT",
      external_id: ext,
      text: t.slice(0, 1200),
      url: permalink
        ? `https://www.reddit.com${permalink}`
        : threadUrl,
      date: created ? new Date(created * 1000).toISOString() : null,
    });
  };

  if (body) push(body, id || `c-${Math.random()}`);
  if (selftext || title)
    push([title, selftext].filter(Boolean).join("\n"), `post-${id}`);

  if (d.replies) walk(d.replies, outItems, threadUrl);
  if (d.children) walk(d.children, outItems, threadUrl);
}

async function fetchThread(url: string): Promise<Item[]> {
  const jsonUrl = url.replace(/\/?$/, "/") + ".json?limit=500&raw_json=1";
  try {
    const res = await fetch(jsonUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; AI-Discovery-Engine/1.0; research)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) {
      console.log("fail", res.status, url);
      return [];
    }
    const json = await res.json();
    const items: Item[] = [];
    walk(json, items, url);
    console.log("ok", items.length, url.split("/").slice(4, 7).join("/"));
    return items;
  } catch (e) {
    console.log("err", String(e).slice(0, 80), url.slice(0, 60));
    return [];
  }
}

async function discoverMore(): Promise<string[]> {
  // Search Reddit listing via old.reddit (sometimes less blocked)
  const qs = [
    "Urban+Company",
    "UrbanClap",
    "%22urban+company%22+cleaning",
    "%22urban+company%22+AC",
    "%22urban+company%22+scam",
  ];
  const found: string[] = [];
  for (const q of qs) {
    const url = `https://www.reddit.com/search.json?q=${q}&sort=relevance&t=all&limit=100&type=link`;
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; AI-Discovery-Engine/1.0; research)",
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        console.log("search", q, res.status);
        continue;
      }
      const json = (await res.json()) as {
        data?: { children?: Array<{ data?: { permalink?: string } }> };
      };
      for (const c of json.data?.children || []) {
        const p = c.data?.permalink;
        if (p) found.push(`https://www.reddit.com${p}`);
      }
      console.log("search", q, "→", json.data?.children?.length || 0);
    } catch (e) {
      console.log("search err", q, String(e).slice(0, 60));
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  return found;
}

async function main() {
  const seen = new Set<string>();
  const reviews: Item[] = [];

  try {
    const prev = JSON.parse(await fs.readFile(out, "utf8")) as {
      reviews?: Item[];
    };
    for (const r of prev.reviews || []) {
      const k = r.text.slice(0, 100).toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      reviews.push(r);
    }
    if (reviews.length) console.log("resumed", reviews.length);
  } catch {
    /* fresh */
  }

  const seed = [...new Set([...THREADS, ...EXTRA])].filter(
    (u) => !u.includes("16abcde") && !u.includes("1a1urban") && !u.includes("/urbanclap/"),
  );

  let discovered: string[] = [];
  try {
    discovered = await discoverMore();
  } catch {
    /* ignore */
  }

  const allUrls = [...new Set([...seed, ...discovered])];
  console.log("threads to fetch", allUrls.length);

  for (const url of allUrls) {
    if (reviews.length >= TARGET) break;
    const batch = await fetchThread(url);
    for (const r of batch) {
      const k = r.text.slice(0, 100).toLowerCase();
      if (seen.has(k)) continue;
      // Keep UC-relevant comments; allow shorter service chatter in UC threads
      if (
        !/urban\s*company|urbanclap|\buc\b|home\s*servic|cleaner|ac |plumber|salon|technician|booking|refund|cancel/i.test(
          r.text,
        )
      ) {
        continue;
      }
      seen.add(k);
      reviews.push(r);
      if (reviews.length >= TARGET) break;
    }
    await fs.writeFile(
      out,
      JSON.stringify({ count: reviews.length, reviews }, null, 2),
    );
    await new Promise((r) => setTimeout(r, 600));
  }

  console.log("wrote", reviews.length, "→", out);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
