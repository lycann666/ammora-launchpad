// Shared token presentation + the discovery feed (search/filter/sort,
// table/grid, watchlist, URL-preserved state).

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DEMO_TOKENS, tokenArtwork, type DemoToken } from "@/lib/demo-data";
import { formatCompact, formatNumber } from "@/lib/amounts";
import { lsGet, lsSet, LS_KEYS } from "@/lib/store";
import { PhaseBadge, PhaseProgress } from "@/components/ui";

export function TokenArt({ token, size = 48 }: { token: DemoToken; size?: number }) {
  return (
    <img
      className="token-art"
      src={tokenArtwork(token)}
      alt={`${token.name} artwork`}
      width={size}
      height={size}
      loading="lazy"
      onError={(e) => {
        (e.target as HTMLImageElement).style.visibility = "hidden";
      }}
    />
  );
}

export function tokenUrl(token: DemoToken): string {
  return `/launch/${token.chainId}/${token.address}`;
}

export function useWatchlist() {
  const [list, setList] = useState<string[]>(() => lsGet<string[]>(LS_KEYS.watchlist, []));
  const toggle = (token: DemoToken) => {
    const key = `${token.chainId}:${token.address}`;
    const next = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
    setList(next);
    lsSet(LS_KEYS.watchlist, next);
  };
  const has = (token: DemoToken) => list.includes(`${token.chainId}:${token.address}`);
  return { list, toggle, has };
}

export function WatchButton({ token }: { token: DemoToken }) {
  const { toggle, has } = useWatchlist();
  const saved = has(token);
  return (
    <button
      className="btn btn-sm"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${token.symbol} from watchlist` : `Save ${token.symbol} to watchlist`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(token);
      }}
    >
      {saved ? "★ Saved" : "☆ Watch"}
    </button>
  );
}

export function TokenCard({ token }: { token: DemoToken }) {
  return (
    <Link href={tokenUrl(token)} className="card" style={{ display: "block", color: "inherit", textDecoration: "none" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <TokenArt token={token} size={56} />
        <div style={{ minWidth: 0 }}>
          <div className="strong" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{token.name}</div>
          <div className="small muted">{token.symbol} · {token.holders.toLocaleString()} holders</div>
          <div style={{ marginTop: 4 }}><PhaseBadge token={token} /></div>
        </div>
      </div>
      <p className="small muted" style={{ height: 40, overflow: "hidden", margin: "10px 0" }}>{token.description}</p>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
        <span>Market cap <strong>{formatCompact(token.marketCapUsd)}</strong></span>
        <span style={{ color: token.change24hPct >= 0 ? "var(--success)" : "var(--danger)" }}>
          {token.change24hPct >= 0 ? "+" : ""}{token.change24hPct.toFixed(1)}%
        </span>
      </div>
      <div className="small muted" style={{ marginTop: 4 }}>Vol 24h {formatCompact(token.volume24hUsd)} · Age {Math.round(token.ageHours / 24)}d · by {token.creatorName}</div>
      <div style={{ marginTop: 10 }}><PhaseProgress token={token} showNumbers={false} /></div>
      <div style={{ marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className="small muted">{formatNumber(token.quoteReserveWeth, 2)} / {formatNumber(token.targetWeth, 2)} WETH</span>
        <WatchButton token={token} />
      </div>
    </Link>
  );
}

export type SortKey = "marketCap" | "volume" | "change" | "newest" | "progress";
export type PhaseFilter = "all" | "curve" | "near" | "graduated";

export function DiscoveryFeed({ initialQ = "", initialPhase = "all" }: { initialQ?: string; initialPhase?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(initialQ);
  const [phase, setPhase] = useState<PhaseFilter>((initialPhase as PhaseFilter) || "all");
  const [sort, setSort] = useState<SortKey>("marketCap");
  const [view, setView] = useState<"table" | "grid">("table");
  const [visible, setVisible] = useState(12);

  const filtered = useMemo(() => {
    let list = DEMO_TOKENS.slice();
    if (phase !== "all") list = list.filter((t) => t.phase === phase);
    const query = q.trim().toLowerCase();
    if (query) {
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.symbol.toLowerCase().includes(query) ||
          t.address.toLowerCase().includes(query),
      );
    }
    const sorters: Record<SortKey, (a: DemoToken, b: DemoToken) => number> = {
      marketCap: (a, b) => b.marketCapUsd - a.marketCapUsd,
      volume: (a, b) => b.volume24hUsd - a.volume24hUsd,
      change: (a, b) => b.change24hPct - a.change24hPct,
      newest: (a, b) => a.ageHours - b.ageHours,
      progress: (a, b) => b.quoteReserveWeth / b.targetWeth - a.quoteReserveWeth / a.targetWeth,
    };
    return list.sort(sorters[sort]);
  }, [q, phase, sort]);

  const shown = filtered.slice(0, visible);

  const syncUrl = (nextQ: string, nextPhase: PhaseFilter) => {
    const params = new URLSearchParams(searchParams.toString());
    if (nextQ) params.set("q", nextQ); else params.delete("q");
    if (nextPhase !== "all") params.set("phase", nextPhase); else params.delete("phase");
    router.replace(`/launches?${params.toString()}`, { scroll: false });
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", margin: "14px 0" }}>
        <div role="tablist" aria-label="Phase" style={{ display: "flex", gap: 4 }}>
          {(["all", "curve", "near", "graduated"] as PhaseFilter[]).map((p) => (
            <button
              key={p}
              role="tab"
              aria-selected={phase === p}
              className={`btn btn-sm ${phase === p ? "btn-primary" : ""}`}
              onClick={() => { setPhase(p); syncUrl(q, p); }}
            >
              {p === "all" ? "New" : p === "curve" ? "On curve" : p === "near" ? "Near graduation" : "Graduated"}
            </button>
          ))}
        </div>
        <input
          className="input"
          style={{ maxWidth: 260 }}
          type="search"
          placeholder="Search name, symbol or address…"
          aria-label="Search tokens"
          value={q}
          onChange={(e) => { setQ(e.target.value); syncUrl(e.target.value, phase); }}
        />
        <select className="select" style={{ width: "auto" }} aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
          <option value="marketCap">Market cap</option>
          <option value="volume">Volume 24h</option>
          <option value="change">Change 24h</option>
          <option value="newest">Newest</option>
          <option value="progress">Graduation progress</option>
        </select>
        <div role="group" aria-label="View" style={{ display: "flex", gap: 4 }}>
          <button className={`btn btn-sm ${view === "table" ? "btn-primary" : ""}`} onClick={() => setView("table")}>Table</button>
          <button className={`btn btn-sm ${view === "grid" ? "btn-primary" : ""}`} onClick={() => setView("grid")}>Grid</button>
        </div>
        {(q || phase !== "all") ? (
          <button className="btn btn-sm" onClick={() => { setQ(""); setPhase("all"); syncUrl("", "all"); }}>Reset filters</button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 32 }}>
          <div className="strong">No tokens match your search</div>
          <p className="muted small">Try a different name, symbol or address — or clear the filters.</p>
          <button className="btn" onClick={() => { setQ(""); setPhase("all"); syncUrl("", "all"); }}>Clear search and filters</button>
        </div>
      ) : view === "table" ? (
        <div className="table-wrap" role="region" aria-label="Token table — scroll horizontally to see all columns">
          <table className="data">
            <thead>
              <tr>
                <th>#</th><th>Token</th><th className="num">Price</th><th className="num">Market cap</th>
                <th className="num">24h</th><th className="num">Volume 24h</th><th className="num">Holders</th>
                <th className="num">Age</th><th>Graduation</th><th></th>
              </tr>
            </thead>
            <tbody>
              {shown.map((t, i) => (
                <tr key={t.address}>
                  <td>{i + 1}</td>
                  <td>
                    <Link href={tokenUrl(t)} className="token-row-link">
                      <TokenArt token={t} size={32} />
                      <span>{t.name} <span className="sym">{t.symbol}</span></span>
                    </Link>
                  </td>
                  <td className="num">${t.priceUsd.toFixed(4)}</td>
                  <td className="num">{formatCompact(t.marketCapUsd)}</td>
                  <td className="num" style={{ color: t.change24hPct >= 0 ? "var(--success)" : "var(--danger)" }}>
                    {t.change24hPct >= 0 ? "+" : ""}{t.change24hPct.toFixed(1)}%
                  </td>
                  <td className="num">{formatCompact(t.volume24hUsd)}</td>
                  <td className="num">{t.holders.toLocaleString()}</td>
                  <td className="num">{t.ageHours < 24 ? `${t.ageHours}h` : `${Math.round(t.ageHours / 24)}d`}</td>
                  <td style={{ minWidth: 140 }}><PhaseProgress token={t} showNumbers={false} /></td>
                  <td><WatchButton token={t} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-3">
          {shown.map((t) => <TokenCard key={t.address} token={t} />)}
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
        <span className="small muted">Showing {shown.length} of {filtered.length} tokens · Updated just now (DEMO data)</span>
        {filtered.length > visible ? (
          <button className="btn" onClick={() => setVisible((v) => v + 12)}>Load more</button>
        ) : null}
      </div>
    </div>
  );
}
