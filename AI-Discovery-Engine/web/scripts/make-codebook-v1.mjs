import { readFileSync, writeFileSync } from "fs";

const cb = JSON.parse(readFileSync("src/data/codebook.v0.json", "utf8"));
cb.version = "v1";
cb.updated_at = "2026-12-10";
cb.notes =
  "Phase 4 hardened codebook after human review of Wave 1 AI drafts. Clarifies company-disclosure handling, trust-barrier vs habit-driver confusion, and price-renewal friction. Do not infer labels from stereotypes, usernames, or sentiment alone.";

function find(id, code) {
  return cb.dimensions.find((d) => d.id === id).codes.find((c) => c.code === code);
}

find("return_reason_or_barrier", "barrier_trust_broken").do_not_infer =
  "Requires explicit never-return / destroyed trust language. Do not apply because a positive user says they 'go to' UC, or from anger alone.";

find("return_reason_or_barrier", "driver_saved_pro_or_habit").do_not_infer =
  "Requires stated repeat habit or saved pro. Never apply to company disclosures that mention repeat customers as a KPI.";

find("need_expectation", "expect_fair_price_transparency").definition =
  "Expects clear pricing without surprise add-ons or opaque renewal jumps (descriptive only; no coupon solutions).";
find("need_expectation", "expect_fair_price_transparency").positive_example =
  "Renewal price jumped sharply after first cleaning subscription.";

find("alternative_workaround", "alt_local_pro").do_not_infer =
  "Requires an explicit local/society/regular technician alternative. Do not infer from non-return alone.";

const json = JSON.stringify(cb, null, 2);
writeFileSync("src/data/codebook.v1.json", json);
writeFileSync("../data/codebook.v1.json", json);
console.log("codebook v1 written");
