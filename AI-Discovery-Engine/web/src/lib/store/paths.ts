import path from "path";

/**
 * Local: persist under web/data/store (gitignored runtime files OK; seeds live in src/data).
 * Vercel: /tmp is writable but ephemeral — fine for mentor session demos until Postgres.
 */
export function getStoreDir(): string {
  if (process.env.STORE_DIR) {
    return process.env.STORE_DIR;
  }
  if (process.env.VERCEL) {
    return path.join("/tmp", "ai-discovery-store");
  }
  return path.join(process.cwd(), "data", "store");
}

export function getSourcesPath(): string {
  return path.join(getStoreDir(), "sources.json");
}

export function getEvidencePath(): string {
  return path.join(getStoreDir(), "evidence.json");
}

export function getMetaPath(): string {
  return path.join(getStoreDir(), "meta.json");
}
