/**
 * Expand Reddit corpus via PullPush public archive API.
 * Writes checkpoint after each successful batch so partial harvests survive hangs.
 */
import { promises as fs } from "fs";
import path from "path";

const out = path.join(process.cwd(), "../data/wave2/reddit.pullpush.json");
const TARGET = 400;

type Item = {
  source_id: "SRC-REDDIT";
  external_id: string;
  text: string;
  url: string;
  date: string | null;
};

async function dig(
  kind: "submission" | "comment",
  q: string,
  size: number,
  attempt = 1,
): Promise<Item[]> {
  const url = `https://api.pullpush.io/reddit/search/${kind}/?q=${encodeURIComponent(q)}&size=${size}`;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "AI-Discovery-Engine/1.0 (research)" },
      signal: AbortSignal.timeout(45000),
    });
    if (!res.ok) {
      console.log(kind, q, "status", res.status);
      if ((res.status === 503 || res.status === 429) && attempt < 3) {
        await new Promise((r) => setTimeout(r, 3000 * attempt));
        return dig(kind, q, size, attempt + 1);
      }
      return [];
    }
    const json = (await res.json()) as {
      data?: Array<Record<string, unknown>>;
    };
    const items: Item[] = [];
    for (const d of json.data || []) {
      const id = String(d.id || "");
      const title = String(d.title || "");
      const selftext = String(d.selftext || "");
      const body = String(d.body || "");
      const text = (
        kind === "submission"
          ? [title, selftext].filter(Boolean).join("\n")
          : body
      )
        .replace(/\s+/g, " ")
        .trim();
      if (!id || text.length < 40) continue;
      if (text === "[deleted]" || text === "[removed]") continue;
      if (
        !/urban\s*company|urbanclap|\buc\b/i.test(text) &&
        !/home\s*servic|cleaner|ac service|plumber|salon/i.test(text)
      ) {
        continue;
      }
      const permalink = String(d.permalink || "");
      items.push({
        source_id: "SRC-REDDIT",
        external_id: `${kind}-${id}`,
        text: text.slice(0, 1200),
        url: permalink
          ? `https://www.reddit.com${permalink}`
          : `https://www.reddit.com/comments/${id}`,
        date: d.created_utc
          ? new Date(Number(d.created_utc) * 1000).toISOString()
          : null,
      });
    }
    console.log(kind, q, "→", items.length);
    return items;
  } catch (e) {
    console.log(kind, q, "err", String(e).slice(0, 80));
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 4000));
      return dig(kind, q, Math.min(size, 25), attempt + 1);
    }
    return [];
  }
}

async function checkpoint(reviews: Item[]) {
  await fs.writeFile(
    out,
    JSON.stringify({ count: reviews.length, reviews }, null, 2),
  );
}

async function main() {
  const queries = [
    "UrbanClap",
    "Urban Company",
    "urbancompany",
    "\"urban company\"",
    "\"urban clap\"",
    "UrbanClap app",
    "Urban Company service",
  ];
  const seen = new Set<string>();
  const reviews: Item[] = [];

  // Resume from prior checkpoint if present
  try {
    const prev = JSON.parse(await fs.readFile(out, "utf8")) as {
      reviews?: Item[];
    };
    for (const r of prev.reviews || []) {
      const key = r.text.slice(0, 100).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      reviews.push(r);
    }
    if (reviews.length) console.log("resumed", reviews.length, "from checkpoint");
  } catch {
    /* fresh */
  }

  for (const q of queries) {
    if (reviews.length >= TARGET) break;
    for (const kind of ["submission", "comment"] as const) {
      if (reviews.length >= TARGET) break;
      const batch = await dig(kind, q, 50);
      let added = 0;
      for (const r of batch) {
        const key = r.text.slice(0, 100).toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        reviews.push(r);
        added++;
        if (reviews.length >= TARGET) break;
      }
      if (added > 0) {
        await checkpoint(reviews);
        console.log("checkpoint", reviews.length);
      }
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  await checkpoint(reviews);
  console.log("wrote", reviews.length, "→", out);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
