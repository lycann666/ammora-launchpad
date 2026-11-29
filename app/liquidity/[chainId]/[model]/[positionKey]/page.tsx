"use client";

import { use, useState } from "react";
import Link from "next/link";
import { DEMO_ACTIVITY, DEMO_POSITIONS } from "@/lib/demo-data";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { formatNumber, shortAddress } from "@/lib/amounts";
import { useScenario } from "@/components/ScenarioContext";
import { Metric } from "@/components/ui";

type ActionKind = "Add" | "Remove" | "Collect fees" | "Close";

const UNSUPPORTED: Record<string, { action: string; reason: string }[]> = {
  "ARL v1": [
    { action: "Migrate to ALMM", reason: "Position migration is not supported for ARL v1 positions in this demo profile." },
    { action: "Set a custom fee tier", reason: "Fee tiers are fixed for ARL v1 in this demo profile; custom tiers are not supported." },
    { action: "Single-sided deposit", reason: "ARL v1 requires both assets in this demo profile; single-sided deposits are not supported." },
  ],
  ALMM: [
    { action: "Auto-rebalance bins", reason: "Automatic bin rebalancing is not supported for ALMM in this demo profile." },
    { action: "Concentrated single-bin range", reason: "Single-bin concentrated ranges are not supported for ALMM in this demo profile." },
    { action: "Migrate to ARL v1", reason: "Position migration is not supported for ALMM positions in this demo profile." },
  ],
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

export default function PositionDetailPage({
  params,
}: {
  params: Promise<{ chainId: string; model: string; positionKey: string }>;
}) {
  const { chainId, model, positionKey } = use(params);
  const { address } = useScenario();
  const [action, setAction] = useState<ActionKind | null>(null);
  const [amount, setAmount] = useState("");
  const [reviewed, setReviewed] = useState(false);
  const [posting, setPosting] = useState(false);

  const decodedModel = decodeURIComponent(model);
  const chainOk = Number(chainId) === CHAIN_ID;
  const position = DEMO_POSITIONS.find((p) => p.key === positionKey && p.model === decodedModel);
  const history = DEMO_ACTIVITY.filter((a) => a.type === "liquidity");

  if (!chainOk || !position) {
    return (
      <div className="container page">
        <h1>Position not found</h1>
        <p className="muted">
          {!chainOk
            ? `No positions are shown for chain ${chainId}. Positions in this profile live on ${CHAIN_NAME} (${CHAIN_ID}).`
            : `No position with key ${positionKey} exists for model ${decodedModel} in this demo sample.`}
        </p>
        <Link className="btn" href="/liquidity">Back to Liquidity</Link>
      </div>
    );
  }

  const defaultAmount =
    action === "Collect fees"
      ? String(position.feesUsd)
      : action === "Remove" || action === "Close"
        ? String(position.principalUsd)
        : "";

  const confirmAction = async () => {
    if (!action) return;
    setPosting(true);
    await postOps({
      operation: `demo-liquidity-${action.toLowerCase().replace(/ /g, "-")}-review`,
      chainId: CHAIN_ID,
      sender: address ?? "no-scenario-address",
      status: "draft",
      detail: `Demo ${action} reviewed for position ${position.key} (${position.model}, ${position.pool}). Amount: ${amount || defaultAmount || "—"}. No transaction was sent.`,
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
        <Link href="/liquidity">Liquidity</Link> · {CHAIN_NAME} ({CHAIN_ID})
      </p>
      <h1>
        {position.pool} <span className="badge badge-violet">{position.model}</span>
      </h1>
      <p className="muted">
        Position <span className="mono">{position.key}</span> · Token {position.token} ·{" "}
        <strong>DEMO sample data</strong>, not live pool data.
      </p>

      <div className="card">
        <dl className="kv">
          <dt>Position key</dt>
          <dd className="mono">{position.key}</dd>
          <dt>Model</dt>
          <dd>{position.model}</dd>
          <dt>Pool</dt>
          <dd>{position.pool}</dd>
          <dt>Owner</dt>
          <dd className="mono">{position.owner}</dd>
          <dt>Range / bins</dt>
          <dd>
            {position.model === "ALMM"
              ? "ALMM bins note (DEMO): bins are shown as a sample allocation — no live bin ranges are verified on GIWA Sepolia 91342."
              : "ARL v1 range note (DEMO): full-range sample position — no live range is verified on GIWA Sepolia 91342."}
          </dd>
        </dl>
      </div>

      <h2>Position</h2>
      <div className="grid grid-2">
        <div className="card"><Metric label="Principal" value={`$${formatNumber(position.principalUsd, 2)}`} sub="DEMO sample value" /></div>
        <div className="card"><Metric label="Fees earned" value={`$${formatNumber(position.feesUsd, 2)}`} sub="DEMO sample value" /></div>
      </div>

      <h2>Actions</h2>
      <p className="small muted">Each action opens a review dialog. Confirming records a labeled demo entry only — no transaction is sent.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {(["Add", "Remove", "Collect fees", "Close"] as ActionKind[]).map((a) => (
          <button
            key={a}
            className={`btn ${a === "Close" ? "btn-danger" : a === "Add" ? "btn-primary" : ""}`}
            onClick={() => { setAction(a); setReviewed(false); setAmount(""); }}
          >
            {a}
          </button>
        ))}
      </div>

      <h2>History</h2>
      {history.length === 0 ? (
        <p className="muted small">No liquidity activity recorded in this demo sample.</p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Time</th>
                <th>Token</th>
                <th>Detail</th>
                <th>Status</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {history.map((a) => (
                <tr key={a.id}>
                  <td>{a.time}</td>
                  <td>{a.token}</td>
                  <td>{a.detail}</td>
                  <td><span className={`badge ${a.status === "verified" ? "badge-green" : "badge-amber"}`}>{a.status} (DEMO)</span></td>
                  <td><Link href={`/transactions/${CHAIN_ID}/${a.hash}`}>View receipt</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Advanced actions</h2>
      <p className="small muted">These actions are unsupported for {position.model} in this demo profile.</p>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Action</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {(UNSUPPORTED[position.model] ?? []).map((u) => (
              <tr key={u.action}>
                <td>{u.action}</td>
                <td>{u.reason}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p style={{ marginTop: 16 }}>
        <Link href="/liquidity">Back to Liquidity</Link>
        {" · "}
        <Link href={`/launch/${CHAIN_ID}/${position.token === "NORTH" ? "0xE55a000000000000000000000000000000000005" : "0xA11ce00000000000000000000000000000000001"}`}>
          View {position.token} token
        </Link>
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
                  <div className="small" style={{ marginTop: 4 }}>Recorded in the demo operations journal only. No liquidity moved and no signature was requested.</div>
                </div>
                <button className="btn btn-primary" onClick={closeDialog}>Done</button>
              </>
            ) : (
              <>
                <dl className="kv">
                  <dt>Position</dt>
                  <dd className="mono">{position.key} ({position.model}, {position.pool})</dd>
                  <dt>Owner / recipient</dt>
                  <dd className="mono">{position.owner}</dd>
                  <dt>Sender</dt>
                  <dd>{address ? <span className="mono">{address}</span> : "No scenario account selected"}</dd>
                  <dt>Principal</dt>
                  <dd>${formatNumber(position.principalUsd, 2)} (DEMO)</dd>
                  <dt>Fees</dt>
                  <dd>${formatNumber(position.feesUsd, 2)} (DEMO)</dd>
                  <dt>Costs</dt>
                  <dd>No gas — DEMO review only, no transaction is sent.</dd>
                </dl>
                <label className="field" htmlFor="liq-action-amount">
                  Amount (USD, demo)
                </label>
                <input
                  id="liq-action-amount"
                  className="input"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={defaultAmount || "e.g. 100"}
                />
                <div className="field-hint">
                  {action === "Collect fees" ? `Uncollected fees in this demo sample: $${formatNumber(position.feesUsd, 2)}.` : null}
                  {action === "Close" ? "Closing removes the full principal and collects outstanding fees in the demo review." : null}
                </div>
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
