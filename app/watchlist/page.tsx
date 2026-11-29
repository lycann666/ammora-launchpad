"use client";

import Link from "next/link";
import { useState } from "react";
import { tokenByAddress } from "@/lib/demo-data";
import { formatCompact } from "@/lib/amounts";
import { lsGet, lsSet, LS_KEYS } from "@/lib/store";
import { EmptyState, PhaseBadge } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";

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

  const entries = keys
    .map(parseKey)
    .filter((e): e is WatchlistEntry => e !== null);

  const resolved = entries
    .map((entry) => ({ entry, token: tokenByAddress(entry.chainId, entry.address) }))
    .filter((r): r is { entry: WatchlistEntry; token: NonNullable<ReturnType<typeof tokenByAddress>> } => r.token !== undefined);
  const unresolved = entries.filter(
    (entry) => tokenByAddress(entry.chainId, entry.address) === undefined,
  );

  const remove = (key: string) => {
    const next = keys.filter((k) => k !== key);
    setKeys(next);
    lsSet(LS_KEYS.watchlist, next);
  };

  return (
    <div className="container page">
      <h1>Watchlist</h1>
      <p className="muted">
        Tokens you saved to watch. Your watchlist is stored in this browser by default — it is not
        synced to an account and will not follow you to another device or browser.
      </p>

      {resolved.length === 0 && unresolved.length === 0 ? (
        <EmptyState
          title="Your watchlist is empty"
          body="Save tokens from the discovery feed to keep them here. Your watchlist lives in this browser, so it stays private to this device."
          actionLabel="Discover launches"
          actionHref="/"
        />
      ) : (
        <>
          {resolved.length > 0 ? (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th className="num">Price</th>
                    <th className="num">Market cap</th>
                    <th>Phase</th>
                    <th></th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {resolved.map(({ entry, token }) => (
                    <tr key={entry.key}>
                      <td>
                        <Link href={tokenUrl(token)} className="token-row-link">
                          <TokenArt token={token} size={32} />
                          <span>
                            {token.name} <span className="sym">{token.symbol}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="num">${token.priceUsd.toFixed(4)}</td>
                      <td className="num">{formatCompact(token.marketCapUsd)}</td>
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
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {unresolved.length > 0 ? (
            <div className="notice notice-amber" style={{ marginTop: 16 }}>
              <div className="strong">Some saved entries are unavailable</div>
              <p className="small" style={{ margin: "6px 0 0" }}>
                {unresolved.length} saved {unresolved.length === 1 ? "entry" : "entries"} no longer
                resolve to a token in this DEMO catalogue — the token may have been removed, or the
                saved address belongs to a different chain. They are listed below so you can remove
                them.
              </p>
              <ul className="small" style={{ margin: "10px 0 0", paddingLeft: 18 }}>
                {unresolved.map((entry) => (
                  <li key={entry.key} style={{ marginBottom: 6 }}>
                    <code className="mono">{entry.key}</code>{" "}
                    <button
                      className="btn btn-sm"
                      type="button"
                      onClick={() => remove(entry.key)}
                      aria-label={`Remove unavailable entry ${entry.key} from watchlist`}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="small muted" style={{ marginTop: 16 }}>
            {resolved.length} saved {resolved.length === 1 ? "token" : "tokens"} ·{" "}
            <Link href="/">Discover more launches</Link>
          </p>
        </>
      )}

      <p className="small muted" style={{ marginTop: 16 }}>
        DEMO data only — prices and market caps are sample figures, not live chain data.
      </p>
    </div>
  );
}
