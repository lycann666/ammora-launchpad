// Shared token presentation + the live discovery feed (search/filter/sort,
// table/grid, watchlist, URL-preserved state). All rows come from the live
// /api/tokens discovery scan — never invented.

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { livePhase, tokenArtwork, tokenUrl, type LiveToken } from "@/lib/live";

export { tokenUrl };
import { formatNumber } from "@/lib/amounts";
import { lsGet, lsSet, LS_KEYS } from "@/lib/store";
import { PhaseBadge, PhaseProgress } from "@/components/ui";

export function TokenArt({ token, size = 48 }: { token: LiveToken; size?: number }) {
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

export function useWatchlist() {
  const [list, setList] = useState<string[]>(() => lsGet<string[]>(LS_KEYS.watchlist, []));
  const toggle = (token: LiveToken) => {
    const key = `${token.chainId}:${token.address}`;
    const next = list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
    setList(next);
    lsSet(LS_KEYS.watchlist, next);
  };
  const has = (token: LiveToken) => list.includes(`${token.chainId}:${token.address}`);
  return { list, toggle, has };
}

export function WatchButton({ token }: { token: LiveToken }) {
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

export function TokenCard({ token }: { token: LiveToken }) {
  return (
    <Link href={tokenUrl(token)} className="card" style={{ display: "block", color: "inherit", textDecoration: "none" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <TokenArt token={token} size={56} />
        <div style={{ minWidth: 0 }}>
          <div className="strong" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{token.name}</div>
          <div className="small muted">{token.symbol} · Config #{token.configId}</div>
          <div style={{ marginTop: 4 }}><PhaseBadge token={token} /></div>
        </div>
      </div>
      <p className="small muted" style={{ height: 40, overflow: "hidden", margin: "10px 0" }}>{token.description || "No description in the launch metadata."}</p>
      <div className="small muted">Created block {token.createdBlock} · by <span className="mono">{token.creator.slice(0, 10)}…</span></div>
      <div style={{ marginTop: 10 }}><PhaseProgress token={token} showNumbers={false} /></div>
      <div style={{ marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className="small muted">{formatNumber(token.quoteReserveWeth, 2)} / {formatNumber(token.targetWeth, 2)} WETH</span>
        <WatchButton token={token} />
      </div>
    </Link>
  );
}

export type SortKey = "newest" | "progress" | "name";
export type PhaseFilter = "all" | "curve" | "near" | "graduated";

export interface ScanInfo {
  fromBlock: string;
  toBlock: string;
  scannedBlocks: string;
  logCount: number;
  launchCreatedCount: number;
  headBlock: string;
  checkedAt: string;
}

export function DiscoveryFeed({ initialQ = "", initialPhase = "all" }: { initialQ?: string; initialPhase?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(initialQ);
  const [phase, setPhase] = useState<PhaseFilter>((initialPhase as PhaseFilter) || "all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [view, setView] = useState<"table" | "grid">("table");
  const [visible, setVisible] = useState(12);
  const [tokens, setTokens] = useState<LiveToken[]>([]);
  const [scan, setScan] = useState<ScanInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [windowBlocks, setWindowBlocks] = useState(10000);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/tokens?window=${windowBlocks}`)
      .then(async (r) => {
        const json = await r.json();
        if (cancelled) return;
        if (!r.ok || json.ok === false) throw new Error(json.error || "Discovery scan failed.");
        setTokens(json.tokens as LiveToken[]);
        setScan(json.scan as ScanInfo);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Discovery scan failed.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [windowBlocks]);

  const filtered = useMemo(() => {
    let list = tokens.slice();
    if (phase !== "all") list = list.filter((t) => livePhase(t) === phase || (phase === "near" && livePhase(t) === "target-reached"));
    const query = q.trim().toLowerCase();
    if (query) {
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.symbol.toLowerCase().includes(query) ||
          t.address.toLowerCase().includes(query) ||
          t.curve.toLowerCase().includes(query),
      );
    }
    const sorters: Record<SortKey, (a: LiveToken, b: LiveToken) => number> = {
      newest: (a, b) => Number(BigInt(b.createdBlock) - BigInt(a.createdBlock)),
      progress: (a, b) => b.quoteReserveWeth / b.targetWeth - a.quoteReserveWeth / a.targetWeth,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return list.sort(sorters[sort]);
  }, [tokens, q, phase, sort]);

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
          <option value="newest">Newest</option>
          <option value="progress">Graduation progress</option>
          <option value="name">Name</option>
        </select>
        <select className="select" style={{ width: "auto" }} aria-label="Scan window" value={String(windowBlocks)} onChange={(e) => setWindowBlocks(Number(e.target.value))}>
          <option value="10000">Last 10,000 blocks</option>
          <option value="25000">Last 25,000 blocks</option>
          <option value="50000">Last 50,000 blocks</option>
        </select>
        <div role="group" aria-label="View" style={{ display: "flex", gap: 4 }}>
          <button className={`btn btn-sm ${view === "table" ? "btn-primary" : ""}`} onClick={() => setView("table")}>Table</button>
          <button className={`btn btn-sm ${view === "grid" ? "btn-primary" : ""}`} onClick={() => setView("grid")}>Grid</button>
        </div>
        {(q || phase !== "all") ? (
          <button className="btn btn-sm" onClick={() => { setQ(""); setPhase("all"); syncUrl("", "all"); }}>Reset filters</button>
        ) : null}
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: "center", padding: 32 }}>
          <div className="strong">Scanning GIWA Sepolia…</div>
          <p className="muted small">Reading LaunchCreated events from the launch factory in bounded block ranges.</p>
        </div>
      ) : error ? (
        <div className="notice notice-red">
          <div className="strong">Live discovery failed</div>
          <div className="small">{error}</div>
          <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => setWindowBlocks((w) => w)}>Retry scan</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 32 }}>
          <div className="strong">No launches found on GIWA Sepolia yet</div>
          <p className="muted small">
            {scan
              ? `Scanned blocks ${scan.fromBlock}–${scan.toBlock} (${scan.scannedBlocks} blocks, ${scan.logCount} factory logs, ${scan.launchCreatedCount} launches). Older launches outside this range are not shown — widen the scan window or paste a token address directly.`
              : "The scan found no launches in the scanned range."}
          </p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
            <Link className="btn btn-primary" href="/create">Create a launch</Link>
            {(q || phase !== "all") ? (
              <button className="btn" onClick={() => { setQ(""); setPhase("all"); syncUrl("", "all"); }}>Clear search and filters</button>
            ) : null}
          </div>
        </div>
      ) : view === "table" ? (
        <div className="table-wrap" role="region" aria-label="Token table — scroll horizontally to see all columns">
          <table className="data">
            <thead>
              <tr>
                <th>#</th><th>Token</th><th>Config</th><th className="num">Quote reserve</th>
                <th className="num">Target</th><th className="num">Created block</th>
                <th>Graduation</th><th></th>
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
                  <td>#{t.configId}</td>
                  <td className="num">{formatNumber(t.quoteReserveWeth, 4)} WETH</td>
                  <td className="num">{formatNumber(t.targetWeth, 2)} WETH</td>
                  <td className="num">{t.createdBlock}</td>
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

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14, flexWrap: "wrap", gap: 8 }}>
        <span className="small muted">
          {scan
            ? `Showing ${shown.length} of ${filtered.length} launches · Scanned blocks ${scan.fromBlock}–${scan.toBlock} · Head block ${scan.headBlock}`
            : `Showing ${shown.length} of ${filtered.length} launches`}
        </span>
        {filtered.length > visible ? (
          <button className="btn" onClick={() => setVisible((v) => v + 12)}>Load more</button>
        ) : null}
      </div>
    </div>
  );
}
