import { promises as fs } from "fs";
import path from "path";

const out = path.join(process.cwd(), "../data/wave2/trustpilot.webfetch.json");

function unescapeJson(s: string): string {
  try {
    return JSON.parse(`"${s}"`);
  } catch {
    return s
      .replace(/\\n/g, " ")
      .replace(/\\"/g, '"')
      .replace(/\s+/g, " ")
      .trim();
  }
}

async function fetchPage(page: number): Promise<string[]> {
  const url =
    page === 1
      ? "https://www.trustpilot.com/review/urbanclap.com"
      : `https://www.trustpilot.com/review/urbanclap.com?page=${page}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
      Accept: "text/html",
    },
  });
  if (!res.ok) {
    console.log(`page ${page} status ${res.status}`);
    return [];
  }
  const html = await res.text();
  const bodies = [...html.matchAll(/"reviewBody"\s*:\s*"((?:\\.|[^"\\])*)"/g)].map(
    (m) => unescapeJson(m[1]),
  );
  // Also grab longer paragraphs that look like reviews
  const paras = [...html.matchAll(/<p[^>]*>([^<]{80,1200})<\/p>/g)].map((m) =>
    m[1].replace(/\s+/g, " ").trim(),
  );
  return [...bodies, ...paras].filter(
    (t) =>
      t.length >= 40 &&
      /urban|clap|book|service|clean|professional|cancel|refund|support|technician/i.test(
        t,
      ),
  );
}

async function main() {
  const seen = new Set<string>();
  const reviews: Array<{ text: string; page: number; url: string }> = [];
  for (let page = 1; page <= 25; page++) {
    const texts = await fetchPage(page);
    let added = 0;
    for (const text of texts) {
      const key = text.slice(0, 100).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      reviews.push({
        text: text.slice(0, 1200),
        page,
        url:
          page === 1
            ? "https://www.trustpilot.com/review/urbanclap.com"
            : `https://www.trustpilot.com/review/urbanclap.com?page=${page}`,
      });
      added += 1;
    }
    console.log(`tp page ${page}: +${added} total=${reviews.length}`);
    if (added === 0 && page > 3) break;
    await new Promise((r) => setTimeout(r, 400));
  }
  await fs.writeFile(out, JSON.stringify({ count: reviews.length, reviews }, null, 2));
  console.log("wrote", reviews.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
