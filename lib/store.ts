// Browser-safe local persistence (localStorage only).
// Server JSON-file persistence lives in lib/server-store.ts — NEVER import
// node:fs/node:path into this module; client components import from here and
// webpack cannot bundle Node builtins for the browser.

export const LS_KEYS = {
  watchlist: "mylaunchpad.watchlist.v1",
  draft: "mylaunchpad.create-draft.v1",
  settings: "mylaunchpad.settings.v1",
  scenario: "mylaunchpad.scenario.v1",
  recentSearches: "mylaunchpad.recent-searches.v1",
  locks: "mylaunchpad.locks.v1",
} as const;

export function lsGet<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function lsSet(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full / private mode — settings stay in memory for the session
  }
}
