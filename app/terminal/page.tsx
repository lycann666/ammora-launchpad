"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { livePhase, progressPct, type LiveToken } from "@/lib/live";
import { formatNumber } from "@/lib/amounts";
import { EmptyState, PhaseBadge, PhaseProgress } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";

type ColumnId = "new" | "near" | "graduated";

const COLUMNS: { id: ColumnId; title: string; definition: string }[] = [
  { id: "new", title: "New", definition: "New: on the curve, under 80% of target" },
  { id: "near", title: "Near graduation", definition: "Near graduation: 80% or more of target" },
  { id: "graduated", title: "Graduated", definition: "Graduated: target reached AND pool migration verified" },
];

function TerminalCard({ token }: { token: LiveToken }) {
  return (
    <Link
      href={tokenUrl(token)}
      className="card"
      style={{ display: "block", color: "inherit", textDecoration: "none", marginBottom: 12 }}
    >
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <TokenArt token={token} size={40} />
        <div style={{ minWidth: 0 }}>
          <div className="strong" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {token.name} <span className="muted" style={{ fontWeight: 400 }}>{token.symbol}</span>
          </div>
          <div style={{ marginTop: 2 }}><PhaseBadge token={token} /></div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 10 }}>
        <span className="muted">Quote reserve</span>
        <strong>{formatNumber(token.quoteReserveWeth, 4)} WETH</strong>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 4 }}>
        <span className="muted">Target</span>
        <strong>{formatNumber(token.targetWeth, 2)} WETH</strong>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 4 }}>
        <span className="muted">Created block</span>
        <strong>{token.createdBlock}</strong>
      </div>
      <div style={{ marginTop: 10 }}>
        <PhaseProgress token={token} showNumbers={false} />
      </div>
    </Link>
  );
}

export default function TerminalPage() {
  const [tokens, setTokens] = useState<LiveToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scanInfo, setScanInfo] = useState<string>("");
  const [activeColumn, setActiveColumn] = useState<ColumnId>("new");

  useEffect(() => {
    fetch("/api/tokens?window=10000")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || json.ok === false) throw new Error(json.error || "Discovery scan failed.");
        setTokens(json.tokens as LiveToken[]);
        setScanInfo(`Scanned blocks ${json.scan.fromBlock}–${json.scan.toBlock} · head block ${json.scan.headBlock}`);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Discovery scan failed."))
      .finally(() => setLoading(false));
  }, []);

  const columns = useMemo(() => {
    const graduated = tokens.filter((t) => livePhase(t) === "graduated").sort((a, b) => Number(BigInt(b.createdBlock) - BigInt(a.createdBlock)));
    const notGraduated = tokens.filter((t) => livePhase(t) !== "graduated");
    const near = notGraduated.filter((t) => progressPct(t) >= 80).sort((a, b) => progressPct(b) - progressPct(a));
    const fresh = notGraduated.filter((t) => progressPct(t) < 80).sort((a, b) => Number(BigInt(b.createdBlock) - BigInt(a.createdBlock)));
    return { new: fresh, near, graduated } as Record<ColumnId, LiveToken[]>;
  }, [tokens]);

  return (
    <div className="container page">
      <style>{`
        .terminal-cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; align-items: start; }
        .terminal-tabs { display: none; }
        @media (max-width: 900px) {
          .terminal-cols { grid-template-columns: 1fr; }
          .terminal-tabs { display: flex; gap: 4px; overflow-x: auto; border-bottom: 1px solid var(--border); margin: 16px 0; }
          .terminal-col { display: none; }
          .terminal-col.active { display: block; }
        }
      `}</style>

      <div>
        <h1>Lifecycle terminal</h1>
        <p className="muted" style={{ margin: "4px 0 0" }}>
          Every launch found in the scanned range, grouped by where it is in its lifecycle. Live chain data. {scanInfo}
        </p>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: "center", padding: 32, marginTop: 16 }}>Scanning GIWA Sepolia…</div>
      ) : error ? (
        <div className="notice notice-red" style={{ marginTop: 16 }}>{error}</div>
      ) : (
        <>
          <div className="terminal-tabs" role="tablist" aria-label="Lifecycle columns">
            {COLUMNS.map((col) => (
              <button
                key={col.id}
                role="tab"
                type="button"
                aria-selected={activeColumn === col.id}
                className={activeColumn === col.id ? "active" : ""}
                onClick={() => setActiveColumn(col.id)}
              >
                {col.title} ({columns[col.id].length})
              </button>
            ))}
          </div>

          <div className="terminal-cols">
            {COLUMNS.map((col) => {
              const list = columns[col.id];
              return (
                <section key={col.id} className={`terminal-col ${activeColumn === col.id ? "active" : ""}`} aria-label={col.title}>
                  <h2 style={{ margin: "16px 0 4px" }}>
                    {col.title} <span className="muted small">({list.length})</span>
                  </h2>
                  <p className="small muted" style={{ margin: "0 0 12px" }}>{col.definition}</p>
                  {list.length === 0 ? (
                    <EmptyState
                      title={`No launches ${col.id === "new" ? "on the curve yet" : col.id === "near" ? "near graduation yet" : "graduated yet"}`}
                      body="Nothing in this lifecycle stage in the scanned range. Widen the scan on the Launches page, or create a launch."
                      actionLabel="Discover launches"
                      actionHref="/"
                    />
                  ) : (
                    list.map((token) => <TerminalCard key={token.address} token={token} />)
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
