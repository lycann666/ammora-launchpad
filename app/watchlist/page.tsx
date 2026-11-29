"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lsGet, lsSet, LS_KEYS } from "@/lib/store";
import { EmptyState, PhaseBadge } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";
import type { LiveToken, } from "@/lib/live";
import { progressPct } from "@/lib/live";

interface WatchlistEntry {
  key: string;
  chainId: number;
  address: string;
}

function parseKey(key: string): WatchlistEntry | null {
  const sep = key.lastIndexOf(":");
  if (sep <= 0) return null;
  const chainId = Number(key.slice(0, sep));
  if (!Number.isFinite(chainId)) return null;
  return { key, chainId, address: key.slice(sep + 1) };
}

export default function WatchlistPage() {
  const [keys, setKeys] = useState<string[]>(() => lsGet<string[]>(LS_KEYS.watchlist, []));
  const [resolved, setResolved] = useState<Map<string, LiveToken>>(new Map());
  const [unresolved, setUnresolved] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const entries = keys
    .map(parseKey)
    .filter((e): e is WatchlistEntry => e !== null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all(
      entries.map(async (entry) => {
        try {
          const res = await fetch(`/api/token/${entry.address}`);
          const json = await res.json();
          if (!json.ok) return { key: entry.key, token: null as LiveToken | null };
          return { key: entry.key, token: json.token as LiveToken };
        } catch {
          return { key: entry.key, token: null as LiveToken | null };
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      const map = new Map<string, LiveToken>();
      const missing: string[] = [];
      for (const r of results) {
        if (r.token) map.set(r.key, r.token);
        else missing.push(r.key);
      }
      setResolved(map);
      setUnresolved(missing);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keys.join(",")]);

  const remove = (key: string) => {
    const next = keys.filter((k) => k !== key);
    setKeys(next);
    lsSet(LS_KEYS.watchlist, next);
  };

  const resolvedEntries = entries.filter((e) => resolved.has(e.key));

  return (
    <div className="container page">
      <h1>Watchlist</h1>
      <p className="muted">
        Tokens you saved to watch. Your watchlist is stored in this browser by default — it is not
        synced to an account and will not follow you to another device or browser. Each entry is
        read live from GIWA Sepolia when you open this page.
      </p>

      {loading ? (
        <p className="muted">Reading your saved tokens live…</p>
      ) : entries.length === 0 ? (
        <EmptyState
          title="Your watchlist is empty"
          body="Save tokens from the discovery feed to keep them here. Your watchlist lives in this browser, so it stays private to this device."
          actionLabel="Discover launches"
          actionHref="/"
        />
      ) : (
        <>
          {resolvedEntries.length > 0 ? (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th className="num">Quote reserve (WETH)</th>
                    <th className="num">Progress</th>
                    <th>Phase</th>
                    <th></th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {resolvedEntries.map((entry) => {
                    const token = resolved.get(entry.key)!;
                    return (
                      <tr key={entry.key}>
                        <td>
                          <Link href={tokenUrl(token)} className="token-row-link">
                            <TokenArt token={token} size={32} />
                            <span>
                              {token.name} <span className="sym">{token.symbol}</span>
                            </span>
                          </Link>
                        </td>
                        <td className="num">{token.quoteReserveWeth.toFixed(4)}</td>
                        <td className="num">{progressPct(token).toFixed(1)}%</td>
                        <td><PhaseBadge token={token} /></td>
                        <td>
                          <Link className="btn btn-sm" href={tokenUrl(token)}>Open</Link>
                        </td>
                        <td>
                          <button
                            className="btn btn-sm"
                            type="button"
                            onClick={() => remove(entry.key)}
                            aria-label={`Remove ${token.symbol} from watchlist`}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}

          {unresolved.length > 0 ? (
            <div className="notice notice-amber" style={{ marginTop: 16 }}>
              <div className="strong">Some saved entries are unavailable</div>
              <p className="small" style={{ margin: "6px 0 0" }}>
                {unresolved.length} saved {unresolved.length === 1 ? "entry" : "entries"} could not be
                resolved to a launch on GIWA Sepolia — the token may not have been launched through
                this factory, or the saved address belongs to a different chain. They are listed
                below so you can remove them.
              </p>
              <ul className="small" style={{ margin: "10px 0 0", paddingLeft: 18 }}>
                {unresolved.map((key) => (
                  <li key={key} style={{ marginBottom: 6 }}>
                    <code className="mono">{key}</code>{" "}
                    <button
                      className="btn btn-sm"
                      type="button"
                      onClick={() => remove(key)}
                      aria-label={`Remove unavailable entry ${key} from watchlist`}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="small muted" style={{ marginTop: 16 }}>
            {resolvedEntries.length} saved {resolvedEntries.length === 1 ? "token" : "tokens"} ·{" "}
            <Link href="/">Discover more launches</Link>
          </p>
        </>
      )}
    </div>
  );
}
