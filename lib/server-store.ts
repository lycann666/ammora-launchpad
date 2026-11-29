// Server-only JSON-file persistence under <project>/data
// (git-ignored, survives restart). Import ONLY from server components and
// API routes — never from client components (node:fs cannot bundle for the
// browser; see lib/store.ts for the browser-safe helpers).

import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}

export function readStore<T>(name: string, fallback: T): T {
  try {
    ensureDir();
    const file = path.join(DATA_DIR, `${name}.json`);
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch {
    return fallback;
  }
}

export function writeStore<T>(name: string, value: T): void {
  ensureDir();
  const file = path.join(DATA_DIR, `${name}.json`);
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, file);
}
