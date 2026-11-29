"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { DEMO_EARN } from "@/lib/demo-data";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { formatNumber } from "@/lib/amounts";
import { Metric } from "@/components/ui";

function statusBadge(status: string): string {
  if (status === "available") return "badge-green";
  if (status === "setup-required") return "badge-amber";
  return "badge-red";
}

function statusLabel(status: string): string {
  if (status === "available") return "Available";
  if (status === "setup-required") return "Setup required";
  return "Not configured";
}

function EarnList() {
  const searchParams = useSearchParams();
  const highlighted = searchParams.get("program");

  return (
    <div className="container page">
      <h1>Earn</h1>
      <p className="muted">
        Staking, vault, presale and distribution programs on {CHAIN_NAME} (chain {CHAIN_ID}). Programs below are{" "}
        <strong>DEMO sample data</strong> — not live chain data. No returns, yields or APY figures are shown anywhere here, because none are
        sourced or verified.
      </p>
      <div className="notice notice-amber">
        Staking, vault, presale and Merkle programs need verified deployments before participation is real. Programs marked setup-required or
        not-configured cannot be joined from this profile.
      </div>
      {highlighted ? (
        <div className="notice notice-blue">
          Program requested: <span className="mono small">{highlighted}</span> — find it in the list below.
        </div>
      ) : null}

      <div className="grid grid-2">
        {DEMO_EARN.map((p) => {
          const id = `${p.module}:${p.contract}`;
          const isHighlighted = highlighted === id;
          return (
            <div className="card" key={id} style={isHighlighted ? { borderColor: "var(--accent)", boxShadow: "0 0 0 2px var(--accent-soft)" } : undefined}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "start" }}>
                <div className="strong" style={{ fontSize: 16 }}>{p.title}</div>
                <span className={`badge ${statusBadge(p.status)}`}>{statusLabel(p.status)}</span>
              </div>
              <dl className="kv" style={{ marginTop: 12 }}>
                <dt>Module</dt>
                <dd>{p.module}</dd>
                <dt>Contract</dt>
                <dd className="mono small">{p.contract}</dd>
                <dt>Chain</dt>
                <dd>{CHAIN_NAME} ({CHAIN_ID})</dd>
              </dl>
              {p.positionUsd !== undefined ? (
                <div style={{ marginTop: 12 }}>
                  <Metric label="Position value" value={`$${formatNumber(p.positionUsd, 2)}`} sub="DEMO sample value" />
                </div>
              ) : null}
              {p.reason ? <p className="small muted" style={{ marginTop: 12 }}>{p.reason}</p> : null}
              <div style={{ marginTop: 14 }}>
                <Link className="btn btn-sm btn-primary" href={`/earn/${p.module}/${CHAIN_ID}/${p.contract}`}>
                  View program
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function EarnPage() {
  return (
    <Suspense fallback={<div className="container page"><h1>Earn</h1><p className="muted">Loading programs…</p></div>}>
      <EarnList />
    </Suspense>
  );
}
