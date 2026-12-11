import fs from "fs";

const p = "data/store/evidence.json";
const raw = fs.readFileSync(p, "utf8");

function findError(s) {
  try {
    JSON.parse(s);
    return null;
  } catch (e) {
    const m = String(e.message).match(/position (\d+)/);
    return m ? Number(m[1]) : null;
  }
}

const pos = findError(raw);
console.log("bytes", raw.length, "errPos", pos);
if (pos != null) {
  console.log("context", JSON.stringify(raw.slice(Math.max(0, pos - 80), pos + 80)));
}

let i = raw.indexOf("[");
if (i < 0) {
  console.error("no array");
  process.exit(1);
}
i += 1;
const items = [];
while (i < raw.length) {
  while (i < raw.length && /[\s,]/.test(raw[i])) i += 1;
  if (raw[i] === "]") break;
  if (raw[i] !== "{") {
    console.log("unexpected at", i, JSON.stringify(raw.slice(i, i + 40)));
    break;
  }
  let depth = 0;
  let inStr = false;
  let esc = false;
  const start = i;
  for (; i < raw.length; i += 1) {
    const c = raw[i];
    if (inStr) {
      if (esc) {
        esc = false;
        continue;
      }
      if (c === "\\") {
        esc = true;
        continue;
      }
      if (c === '"') {
        inStr = false;
        continue;
      }
      continue;
    }
    if (c === '"') {
      inStr = true;
      continue;
    }
    if (c === "{") depth += 1;
    else if (c === "}") {
      depth -= 1;
      if (depth === 0) {
        i += 1;
        break;
      }
    }
  }
  const chunk = raw.slice(start, i);
  try {
    items.push(JSON.parse(chunk));
  } catch (e) {
    console.log("bad object at", start, String(e).slice(0, 120));
    break;
  }
}

console.log("recovered", items.length);
if (items.length < 100) {
  process.exit(1);
}

const byId = new Map();
for (const it of items) byId.set(it.evidence_id, it);
const dedup = [...byId.values()];
const groq = dedup.filter((e) => {
  try {
    return JSON.parse(e.ai_output || "{}").provider === "groq";
  } catch {
    return false;
  }
}).length;
console.log({ dedup: dedup.length, groq });

fs.writeFileSync(`${p}.corrupt.bak`, raw);
fs.writeFileSync(p, JSON.stringify(dedup, null, 2));
console.log("wrote repaired");
