/**
 * Wave 2 — collect public Google Play reviews for Urban Company.
 * Uses google-play-scraper against the public listing (no UC login).
 * Pulls multiple sort orders to clear 1500 unique text reviews.
 */
import { promises as fs } from "fs";
import path from "path";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const gplayMod = require("google-play-scraper");
const gplay = gplayMod.default ?? gplayMod;

const APP_ID = "com.urbanclap.urbanclap";
const TARGET = 1800;
const OUT = path.join(
  process.cwd(),
  "../data/wave2/play-reviews.raw.json",
);

type RawReview = {
  id: string;
  userName: string;
  date: string;
  score: number;
  text: string;
  url?: string;
  thumbsUp?: number;
  replyDate?: string;
  replyText?: string;
  sort?: string;
};

async function fetchBatch(
  sort: number,
  num: number,
  nextPaginationToken?: string,
): Promise<{ data: RawReview[]; nextPaginationToken?: string }> {
  const opts: Record<string, unknown> = {
    appId: APP_ID,
    lang: "en",
    country: "in",
    sort,
    num,
    paginate: true,
  };
  if (nextPaginationToken) {
    opts.nextPaginationToken = nextPaginationToken;
  }
  return gplay.reviews(opts);
}

async function collectSort(
  sortName: string,
  sort: number,
  collected: RawReview[],
  seen: Set<string>,
  target: number,
) {
  let token: string | undefined;
  let pages = 0;
  while (collected.length < target && pages < 40) {
    pages += 1;
    const need = Math.min(150, target - collected.length + 30);
    try {
      const res = await fetchBatch(sort, need, token);
      const batch = res.data || [];
      let added = 0;
      for (const r of batch) {
        const id = String(r.id || "");
        const text = (r.text || "").trim();
        if (!id || seen.has(id)) continue;
        if (text.length < 12) continue;
        seen.add(id);
        collected.push({
          id,
          userName: r.userName || "unknown",
          date: r.date || "",
          score: r.score ?? 0,
          text,
          url: r.url,
          thumbsUp: r.thumbsUp,
          replyDate: r.replyDate,
          replyText: r.replyText,
          sort: sortName,
        });
        added += 1;
        if (collected.length >= target) break;
      }
      token = res.nextPaginationToken;
      console.log(
        `${sortName} p${pages}: +${added} (total ${collected.length})`,
      );
      if (!token || batch.length === 0) break;
      await new Promise((r) => setTimeout(r, 350));
    } catch (err) {
      console.error(`${sortName} p${pages} failed:`, err);
      await new Promise((r) => setTimeout(r, 1500));
      break;
    }
  }
}

async function main() {
  const collected: RawReview[] = [];
  const seen = new Set<string>();

  console.log(`Fetching up to ${TARGET} public Play reviews for ${APP_ID}…`);

  await collectSort("NEWEST", gplay.sort.NEWEST, collected, seen, TARGET);
  if (collected.length < TARGET) {
    await collectSort(
      "HELPFULNESS",
      gplay.sort.HELPFULNESS,
      collected,
      seen,
      TARGET,
    );
  }
  if (collected.length < TARGET) {
    await collectSort("RATING", gplay.sort.RATING, collected, seen, TARGET);
  }

  await fs.mkdir(path.dirname(OUT), { recursive: true });
  await fs.writeFile(
    OUT,
    JSON.stringify(
      {
        appId: APP_ID,
        collected_at: new Date().toISOString(),
        target: TARGET,
        count: collected.length,
        access: "public_play_store_listing",
        reviews: collected,
      },
      null,
      2,
    ),
  );
  console.log(`Wrote ${collected.length} reviews → ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
