// Shared small UI: metrics, phase progress, capability/empty states, notices.

import Link from "next/link";
import { formatCompact, formatNumber } from "@/lib/amounts";
import type { DemoToken } from "@/lib/demo-data";
import { progressPct, phaseLabel } from "@/lib/demo-data";

export function Metric({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <div className="small muted">{label}</div>
      <div className="strong" style={{ fontSize: 20, fontVariantNumeric: "tabular-nums" }}>{value}</div>
      {sub ? <div className="small muted">{sub}</div> : null}
    </div>
  );
}

export function PhaseBadge({ token }: { token: DemoToken }) {
  const targetReached = token.phase !== "graduated" && progressPct(token) >= 100;
  const cls =
    token.phase === "graduated" ? "badge-green" : token.phase === "near" || targetReached ? "badge-amber" : "badge-violet";
  return <span className={`badge ${cls}`}>{phaseLabel(token)}</span>;
}

export function PhaseProgress({ token, showNumbers = true }: { token: DemoToken; showNumbers?: boolean }) {
  const pct = progressPct(token);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
        <span className="muted">Graduation progress</span>
        <span className="strong">{pct.toFixed(1)}%</span>
      </div>
      <div className={`progress ${token.phase === "graduated" ? "progress-green" : ""}`} style={{ marginTop: 4 }}>
        <div style={{ width: `${pct}%` }} />
      </div>
      {showNumbers ? (
        <div className="small muted" style={{ marginTop: 4 }}>
          {formatNumber(token.quoteReserveWeth, 2)} / {formatNumber(token.targetWeth, 2)} WETH · {token.targetLabel}
          {token.phase === "graduated" ? " · Migrated to pool" : token.phase === "near" ? " · Ready soon — migration is a separate step" : pct >= 100 ? " · Target reached — migration is a separate step" : ""}
        </div>
      ) : null}
    </div>
  );
}

export function CapabilityState({
  title,
  reason,
  actionLabel,
  actionHref,
}: {
  title: string;
  reason: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="notice notice-amber">
      <div className="strong">{title}</div>
      <div className="small" style={{ marginTop: 4 }}>{reason}</div>
      {actionLabel && actionHref ? (
        <div style={{ marginTop: 10 }}>
          <Link className="btn btn-sm" href={actionHref}>{actionLabel}</Link>
        </div>
      ) : null}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  actionLabel,
  actionHref,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="card" style={{ textAlign: "center", padding: "32px 16px" }}>
      <div className="strong" style={{ fontSize: 16 }}>{title}</div>
      <p className="muted small">{body}</p>
      {actionLabel && actionHref ? (
        <Link className="btn btn-primary" href={actionHref}>{actionLabel}</Link>
      ) : null}
    </div>
  );
}

export function MarketSummary({ tokens }: { tokens: DemoToken[] }) {
  const totalVolume = tokens.reduce((s, t) => s + t.volume24hUsd, 0);
  const largest = [...tokens].sort((a, b) => b.marketCapUsd - a.marketCapUsd)[0];
  const near = tokens.filter((t) => t.phase === "near").length;
  return (
    <div className="grid grid-4" style={{ margin: "16px 0" }}>
      <div className="card"><Metric label="Tokens listed" value={String(tokens.length)} sub="Indexed on GIWA Sepolia (demo data)" /></div>
      <div className="card"><Metric label="24h volume" value={formatCompact(totalVolume)} sub="All listed tokens, last 24 hours" /></div>
      <div className="card"><Metric label="Largest market cap" value={formatCompact(largest.marketCapUsd)} sub={`${largest.name} (${largest.symbol})`} /></div>
      <div className="card"><Metric label="Near graduation" value={String(near)} sub="At 80% or more of target" /></div>
    </div>
  );
}
