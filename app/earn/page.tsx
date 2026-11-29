"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { capabilities } from "@/lib/sdk-adapters";

function statusBadge(status: string): string {
  if (status === "available") return "badge-green";
  if (status === "setup-required") return "badge-amber";
  return "badge-red";
}

function statusLabel(status: string): string {
  if (status === "available") return "Available";
  if (status === "setup-required") return "Setup required";
  if (status === "blocked-by-deployment") return "No verified deployment";
  if (status === "blocked-by-configuration") return "Blocked by configuration";
  return status;
}

const EARN_MODULES = [
  { module: "vaults", title: "Vaults (Genesis / Yield)", detail: "Deposit into a vault program and track the position." },
  { module: "staking", title: "Staking", detail: "Stake tokens in a staking program." },
  { module: "presale-merkle", title: "Presale & Merkle distributions", detail: "Presale rounds and Merkle-claim distributions." },
  { module: "fee-vault", title: "Creator / Partner FeeVault", detail: "Claim creator and partner fees from launched tokens. See Revenue." },
];

function EarnList() {
  const searchParams = useSearchParams();
  const highlighted = searchParams.get("program");
  const caps = capabilities();
  const byModule = new Map(caps.map((c) => [c.module, c]));

  return (
    <div className="container page">
      <h1>Earn</h1>
      <p className="muted">
        Staking, vault, presale and distribution programs on {CHAIN_NAME} (chain {CHAIN_ID}). Only programs with a
        verified GIWA Sepolia deployment can be joined. No returns, yields or APY figures are shown anywhere here,
        because none are sourced or verified.
      </p>
      <div className="notice notice-amber">
        Staking, vault, presale and Merkle programs need verified deployments before participation is real. Programs
        without a verified deployment cannot be joined from this profile — they are listed honestly as unavailable,
        not faked as open.
      </div>
      {highlighted ? (
        <div className="notice notice-blue">
          Program requested: <span className="mono small">{highlighted}</span> — find it in the list below.
        </div>
      ) : null}

      <div className="grid grid-2">
        {EARN_MODULES.map((p) => {
          const cap = byModule.get(p.module);
          const id = `${p.module}:${CHAIN_ID}`;
          const isHighlighted = highlighted === id;
          return (
            <div className="card" key={id} style={isHighlighted ? { borderColor: "var(--accent)", boxShadow: "0 0 0 2px var(--accent-soft)" } : undefined}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "start" }}>
                <div className="strong" style={{ fontSize: 16 }}>{p.title}</div>
                <span className={`badge ${statusBadge(cap?.status ?? "blocked-by-deployment")}`}>{statusLabel(cap?.status ?? "blocked-by-deployment")}</span>
              </div>
              <dl className="kv" style={{ marginTop: 12 }}>
                <dt>Module</dt>
                <dd>{p.module}</dd>
                <dt>Chain</dt>
                <dd>{CHAIN_NAME} ({CHAIN_ID})</dd>
              </dl>
              <p className="small muted" style={{ marginTop: 12 }}>{p.detail}</p>
              {cap?.reason ? <p className="small muted" style={{ marginTop: 4 }}>{cap.reason}</p> : null}
              {cap?.supportedOperations.length ? (
                <p className="small" style={{ marginTop: 4 }}>Operations: {cap.supportedOperations.join(", ")}</p>
              ) : null}
              <div style={{ marginTop: 14 }}>
                {p.module === "fee-vault" ? (
                  <Link className="btn btn-sm btn-primary" href="/revenue">Open Revenue</Link>
                ) : (
                  <Link className="btn btn-sm" href={`/earn/${p.module}/${CHAIN_ID}/unverified`}>View program</Link>
                )}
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
