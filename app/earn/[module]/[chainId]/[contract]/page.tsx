"use client";

import { use, useState } from "react";
import Link from "next/link";
import { DEMO_EARN } from "@/lib/demo-data";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { formatNumber, shortAddress } from "@/lib/amounts";
import { useScenario } from "@/components/ScenarioContext";
import { CapabilityState, Metric } from "@/components/ui";

type ActionKind = "Deposit" | "Participate" | "Withdraw" | "Claim";

const PROGRAM_ASSET: Record<string, string> = {
  vault: "WETH (demo sample)",
  staking: "AURA (demo sample)",
  presale: "MDW (demo sample)",
  merkle: "Not stated in the demo program record",
};

const PROGRAM_RULES: Record<string, string> = {
  vault: "Flexible deposit: deposit and withdraw in the demo review. No lock-up is stated in the demo record.",
  staking: "Stake AURA in the demo review. Rewards, if any, are not stated — no return figure is sourced or shown.",
  presale: "Participation opens only after the presale escrow is deployed on GIWA Sepolia. No sale terms are live in this profile.",
  merkle: "Claims open only after a Merkle root is published for this program. No root exists in the demo record.",
};

const PROGRAM_DEADLINE: Record<string, string> = {
  vault: "No deadline stated in the demo record.",
  staking: "No deadline stated in the demo record.",
  presale: "No deadline set — the escrow is not deployed yet.",
  merkle: "No deadline — no Merkle root has been published.",
};

async function postOps(body: Record<string, unknown>): Promise<void> {
  try {
    await fetch("/api/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    // Best-effort journal write; the demo note still applies.
  }
}

export default function EarnDetailPage({
  params,
}: {
  params: Promise<{ module: string; chainId: string; contract: string }>;
}) {
  const { module, chainId, contract } = use(params);
  const { scenario, address } = useScenario();
  const [action, setAction] = useState<ActionKind | null>(null);
  const [amount, setAmount] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [posting, setPosting] = useState(false);

  const chainOk = Number(chainId) === CHAIN_ID;
  const program = DEMO_EARN.find(
    (p) => p.module === module && p.contract.toLowerCase() === decodeURIComponent(contract).toLowerCase(),
  );
  const programId = program ? `${program.module}:${program.contract}` : `${module}:${contract}`;

  if (!chainOk || !program) {
    return (
      <div className="container page">
        <h1>Program not found</h1>
        <p className="muted">
          {!chainOk
            ? `No earn programs are shown for chain ${chainId}. Programs in this profile live on ${CHAIN_NAME} (${CHAIN_ID}).`
            : `No ${module} program with contract ${decodeURIComponent(contract)} exists in this demo sample.`}
        </p>
        <Link className="btn" href="/earn">Back to Earn</Link>
      </div>
    );
  }

  const available = program.status === "available";
  const primaryAction: ActionKind = program.module === "presale" || program.module === "merkle" ? "Participate" : "Deposit";
  const secondaryAction: ActionKind = program.module === "merkle" ? "Claim" : "Withdraw";
  const eligible = available && !!address;

  const confirmAction = async () => {
    if (!action) return;
    setPosting(true);
    await postOps({
      operation: `demo-earn-${action.toLowerCase()}-review`,
      chainId: CHAIN_ID,
      sender: address ?? "no-scenario-address",
      status: "draft",
      detail: `Demo ${action} reviewed for ${program.title} (${program.module}, ${program.contract}). Amount: ${amount || "—"}. No transaction was sent.`,
    });
    setPosting(false);
    setReviewed(true);
  };

  const closeDialog = () => {
    setAction(null);
    setReviewed(false);
    setAmount("");
  };

  return (
    <div className="container page">
      <p className="small muted">
        <Link href={`/earn?program=${encodeURIComponent(programId)}`}>Earn</Link> · {CHAIN_NAME} ({CHAIN_ID})
      </p>
      <h1>{program.title}</h1>
      <p className="muted">
        <span className={`badge ${program.status === "available" ? "badge-green" : program.status === "setup-required" ? "badge-amber" : "badge-red"}`}>
          {program.status === "available" ? "Available" : program.status === "setup-required" ? "Setup required" : "Not configured"}
        </span>{" "}
        <strong>DEMO sample data</strong> — not live chain data. No APY or return is shown, because none is sourced.
      </p>

      <div className="card">
        <dl className="kv">
          <dt>Module</dt>
          <dd>{program.module}</dd>
          <dt>Contract</dt>
          <dd className="mono small">{program.contract}</dd>
          <dt>Asset</dt>
          <dd>{PROGRAM_ASSET[program.module] ?? "Not stated in the demo program record"}</dd>
          <dt>Authority</dt>
          <dd>Program contract above (demo record) — deployment not verified live on {CHAIN_NAME} for setup-required / not-configured programs.</dd>
          <dt>Rules</dt>
          <dd>{PROGRAM_RULES[program.module] ?? "No rules stated in the demo record."}</dd>
          <dt>Deadline</dt>
          <dd>{PROGRAM_DEADLINE[program.module] ?? "No deadline stated in the demo record."}</dd>
        </dl>
      </div>

      <h2>Your position / allocation</h2>
      {program.positionUsd !== undefined ? (
        <div className="grid grid-2">
          <div className="card"><Metric label="Position value" value={`$${formatNumber(program.positionUsd, 2)}`} sub="DEMO sample value" /></div>
          <div className="card"><Metric label="Program id" value={program.module} sub={shortAddress(program.contract)} /></div>
        </div>
      ) : (
        <div className="card">
          <p className="muted small" style={{ margin: 0 }}>
            No position is recorded for this program in the demo sample. {program.reason ?? ""}
          </p>
        </div>
      )}

      <h2>Eligibility</h2>
      {available ? (
        <div className="notice notice-green">
          Eligible in the DEMO preview — participation here is a demo review only and sends no transaction. Viewing as scenario{" "}
          <strong>{scenario}</strong>
          {address ? (
            <> (<span className="mono">{shortAddress(address)}</span>)</>
          ) : (
            <> with no account selected — select a scenario account before confirming any review.</>
          )}
        </div>
      ) : (
        <div className="notice notice-amber">
          Not eligible to participate in this profile: {program.reason ?? "This program is not configured."}
        </div>
      )}

      <h2>Pending requests</h2>
      <p className="muted small">No pending requests are recorded for this program in the demo sample.</p>

      <h2>Actions</h2>
      {available ? (
        <>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn btn-primary" disabled={!eligible} onClick={() => { setAction(primaryAction); setReviewed(false); setAmount(""); }}>
              {primaryAction}
            </button>
            <button className="btn" disabled={!eligible} onClick={() => { setAction(secondaryAction); setReviewed(false); setAmount(""); }}>
              {secondaryAction}
            </button>
          </div>
          {!address ? <p className="field-hint">Select a scenario account to enable these actions.</p> : null}
        </>
      ) : (
        <CapabilityState
          title={program.status === "setup-required" ? "Setup required — deployment not verified" : "Not configured"}
          reason={program.reason ?? "This program is not available in this profile."}
          actionLabel="View operator capabilities"
          actionHref="/operator?tab=capabilities"
        />
      )}

      <p style={{ marginTop: 16 }}>
        <Link href={`/earn?program=${encodeURIComponent(programId)}`}>Back to Earn (program <span className="mono">{programId}</span>)</Link>
      </p>

      {action ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Review ${action}`}
          style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 100 }}
          onClick={closeDialog}
        >
          <div className="card" style={{ maxWidth: 560, width: "100%", maxHeight: "90vh", overflow: "auto" }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Review — {action}</h2>
            {reviewed ? (
              <>
                <div className="notice notice-green">
                  <strong>Demo {action.toLowerCase()} reviewed — no transaction was sent.</strong>
                  <div className="small" style={{ marginTop: 4 }}>Recorded in the demo operations journal only. No funds moved and no signature was requested.</div>
                </div>
                <button className="btn btn-primary" onClick={closeDialog}>Done</button>
              </>
            ) : (
              <>
                <dl className="kv">
                  <dt>Program</dt>
                  <dd>{program.title}</dd>
                  <dt>Module</dt>
                  <dd>{program.module}</dd>
                  <dt>Contract</dt>
                  <dd className="mono small">{program.contract}</dd>
                  <dt>Asset</dt>
                  <dd>{PROGRAM_ASSET[program.module] ?? "Not stated"}</dd>
                  <dt>Sender</dt>
                  <dd>{address ? <span className="mono">{address}</span> : "No scenario account selected"}</dd>
                  <dt>Costs</dt>
                  <dd>No gas — DEMO review only, no transaction is sent.</dd>
                </dl>
                <label className="field" htmlFor="earn-amount">Amount (demo)</label>
                <input
                  id="earn-amount"
                  className="input"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="e.g. 100"
                />
                <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                  <button className="btn btn-primary" disabled={posting} onClick={confirmAction}>
                    {posting ? "Recording…" : "Confirm demo review"}
                  </button>
                  <button className="btn" onClick={closeDialog}>Cancel</button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
