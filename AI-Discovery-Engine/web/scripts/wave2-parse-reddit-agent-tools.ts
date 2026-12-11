/**
 * Parse agent-tools Reddit .json dumps into data/wave2/reddit.threads.json
 */
import { promises as fs } from "fs";
import path from "path";

const agentTools = path.join(
  process.env.USERPROFILE || "",
  ".cursor/projects/c-Users-Aryan-Desktop-UrbanCompany/agent-tools",
);
const out = path.join(process.cwd(), "../data/wave2/reddit.threads.json");

type Item = {
  source_id: "SRC-REDDIT";
  external_id: string;
  text: string;
  url: string;
  date: string | null;
};

function walk(node: unknown, outItems: Item[]) {
  if (!node) return;
  if (Array.isArray(node)) {
    node.forEach((n) => walk(n, outItems));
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
    if (
      !/urban\s*company|urbanclap|\buc\b|home\s*servic|cleaner|ac |plumber|salon|technician|booking|refund|cancel|warranty|platform fee/i.test(
        t,
      )
    ) {
      return;
    }
    outItems.push({
      source_id: "SRC-REDDIT",
      external_id: ext,
      text: t.slice(0, 1200),
      url: permalink
        ? `https://www.reddit.com${permalink}`
        : "https://www.reddit.com/",
      date: created ? new Date(created * 1000).toISOString() : null,
    });
  };

  if (body) push(body, id || `c-${Math.random()}`);
  if (selftext || (title && selftext !== "[removed]"))
    push([title, selftext].filter(Boolean).join("\n"), `post-${id}`);

  if (d.replies) walk(d.replies, outItems);
  if (d.children) walk(d.children, outItems);
}

async function main() {
  const files = (await fs.readdir(agentTools)).filter((f) => f.endsWith(".txt"));
  const seen = new Set<string>();
  const reviews: Item[] = [];

  for (const f of files) {
    const text = await fs.readFile(path.join(agentTools, f), "utf8");
    const trimmed = text.trim();
    if (!trimmed.startsWith("[") && !trimmed.startsWith("{")) continue;
    if (!/urban|clap|reddit\.com/i.test(trimmed.slice(0, 5000))) continue;
    try {
      const json = JSON.parse(trimmed);
      const batch: Item[] = [];
      walk(json, batch);
      for (const r of batch) {
        const k = r.text.slice(0, 100).toLowerCase();
        if (seen.has(k)) continue;
        seen.add(k);
        reviews.push(r);
      }
      if (batch.length) console.log(f, "→", batch.length);
    } catch {
      /* skip non-json */
    }
  }

  await fs.writeFile(
    out,
    JSON.stringify({ count: reviews.length, reviews }, null, 2),
  );
  console.log("wrote", reviews.length, "→", out);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
