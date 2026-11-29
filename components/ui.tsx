// Shared small UI: metrics, phase progress, capability/empty states, notices.
// All values come from live chain reads; nothing here invents a price,
// holder count or volume.

import Link from "next/link";
import { formatNumber } from "@/lib/amounts";
import type { LiveToken } from "@/lib/live";
import { progressPct, phaseLabel, livePhase } from "@/lib/live";

export function Metric({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <div className="small muted">{label}</div>
      <div className="strong" style={{ fontSize: 20, fontVariantNumeric: "tabular-nums" }}>{value}</div>
      {sub ? <div className="small muted">{sub}</div> : null}
    </div>
  );
}

export function PhaseBadge({ token }: { token: LiveToken }) {
  const p = livePhase(token);
  const cls = p === "graduated" ? "badge-green" : p === "near" || p === "target-reached" ? "badge-amber" : "badge-violet";
  return <span className={`badge ${cls}`}>{phaseLabel(token)}</span>;
}

export function PhaseProgress({ token, showNumbers = true }: { token: LiveToken; showNumbers?: boolean }) {
  const pct = progressPct(token);
  const p = livePhase(token);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
        <span className="muted">Graduation progress</span>
        <span className="strong">{pct.toFixed(1)}%</span>
      </div>
      <div className={`progress ${p === "graduated" ? "progress-green" : ""}`} style={{ marginTop: 4 }}>
        <div style={{ width: `${pct}%` }} />
      </div>
      {showNumbers ? (
        <div className="small muted" style={{ marginTop: 4 }}>
          {formatNumber(token.quoteReserveWeth, 2)} / {formatNumber(token.targetWeth, 2)} WETH · Standard target — 6.5 WETH
          {p === "graduated" ? " · Migrated to pool" : p === "near" ? " · Ready soon — migration is a separate step" : pct >= 100 ? " · Target reached — migration is a separate step" : ""}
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

/** Honest summary of a live discovery scan — counts only, no invented USD figures. */
export function LiveSummary({ count, graduated, near, headBlock }: { count: number; graduated: number; near: number; headBlock: string }) {
  return (
    <div className="grid grid-4" style={{ margin: "16px 0" }}>
      <div className="card"><Metric label="Launches found" value={String(count)} sub="In the scanned block range" /></div>
      <div className="card"><Metric label="Graduated" value={String(graduated)} sub="Migrated to an AMM pool" /></div>
      <div className="card"><Metric label="Near graduation" value={String(near)} sub="At 80% or more of target" /></div>
      <div className="card"><Metric label="Head block" value={headBlock} sub="GIWA Sepolia, at scan time" /></div>
    </div>
  );
}
