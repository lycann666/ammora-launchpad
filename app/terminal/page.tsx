"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DEMO_TOKENS, progressPct, type DemoToken } from "@/lib/demo-data";
import { formatCompact } from "@/lib/amounts";
import { EmptyState, PhaseBadge, PhaseProgress } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";

type ColumnId = "new" | "near" | "graduated";

const COLUMNS: { id: ColumnId; title: string; definition: string }[] = [
  {
    id: "new",
    title: "New",
    definition: "New: on the curve, under 80% of target",
  },
  {
    id: "near",
    title: "Near graduation",
    definition: "Near graduation: 80% or more of target",
  },
  {
    id: "graduated",
    title: "Graduated",
    definition: "Graduated: target reached AND pool migration verified",
  },
];

function formatAge(ageHours: number): string {
  if (ageHours < 24) return `${ageHours}h`;
  return `${Math.round(ageHours / 24)}d`;
}

function TerminalCard({ token }: { token: DemoToken }) {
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
        <span className="muted">Market cap</span>
        <strong>{formatCompact(token.marketCapUsd)}</strong>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 4 }}>
        <span className="muted">Volume 24h</span>
        <strong>{formatCompact(token.volume24hUsd)}</strong>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 4 }}>
        <span className="muted">Age</span>
        <strong>{formatAge(token.ageHours)}</strong>
      </div>
      <div style={{ marginTop: 10 }}>
        <PhaseProgress token={token} showNumbers={false} />
      </div>
    </Link>
  );
}

export default function TerminalPage() {
  const [paused, setPaused] = useState(false);
  const [activeColumn, setActiveColumn] = useState<ColumnId>("new");

  const columns = useMemo(() => {
    const graduated = DEMO_TOKENS.filter((t) => t.phase === "graduated").sort(
      (a, b) => b.marketCapUsd - a.marketCapUsd,
    );
    const notGraduated = DEMO_TOKENS.filter((t) => t.phase !== "graduated");
    const near = notGraduated
      .filter((t) => progressPct(t) >= 80)
      .sort((a, b) => progressPct(b) - progressPct(a));
    const fresh = notGraduated
      .filter((t) => progressPct(t) < 80)
      .sort((a, b) => a.ageHours - b.ageHours);
    return { new: fresh, near, graduated } as Record<ColumnId, DemoToken[]>;
  }, []);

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

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1>Lifecycle terminal</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Every launch, grouped by where it is in its lifecycle. DEMO sample data — not live chain data.
          </p>
        </div>
        <button
          className="btn"
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
        >
          {paused ? "▶ Resume updates" : "⏸ Pause updates"}
        </button>
      </div>

      {paused ? (
        <div className="notice notice-amber" role="status">
          <span className="badge badge-amber">Paused</span>{" "}
          <span className="small">Live updates are paused. The figures below are static DEMO data, so nothing changes while paused.</span>
        </div>
      ) : null}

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
          const tokens = columns[col.id];
          return (
            <section
              key={col.id}
              className={`terminal-col ${activeColumn === col.id ? "active" : ""}`}
              aria-label={col.title}
            >
              <h2 style={{ margin: "16px 0 4px" }}>
                {col.title} <span className="muted small">({tokens.length})</span>
              </h2>
              <p className="small muted" style={{ margin: "0 0 12px" }}>{col.definition}</p>
              {tokens.length === 0 ? (
                <EmptyState
                  title={`No tokens ${col.id === "new" ? "on the curve yet" : col.id === "near" ? "near graduation yet" : "graduated yet"}`}
                  body="Nothing in this lifecycle stage right now. Check back later or browse all launches."
                  actionLabel="Discover launches"
                  actionHref="/"
                />
              ) : (
                tokens.map((token) => <TerminalCard key={token.address} token={token} />)
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
