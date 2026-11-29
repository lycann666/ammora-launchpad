"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DEMO_POSITIONS } from "@/lib/demo-data";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { formatNumber, shortAddress } from "@/lib/amounts";
import { useScenario } from "@/components/ScenarioContext";
import { CapabilityState, EmptyState } from "@/components/ui";

const POOLS = ["NORTH / WETH", "AURA / WETH"] as const;

type ModelFilter = "All" | "ARL v1" | "ALMM";

export default function LiquidityPage() {
  const { address } = useScenario();
  const [modelFilter, setModelFilter] = useState<ModelFilter>("All");
  const [formOpen, setFormOpen] = useState(false);
  const [pool, setPool] = useState<(typeof POOLS)[number]>("NORTH / WETH");
  const [amountA, setAmountA] = useState("");
  const [amountB, setAmountB] = useState("");
  const [rangeNote, setRangeNote] = useState("");
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [posting, setPosting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(
    () => (modelFilter === "All" ? DEMO_POSITIONS : DEMO_POSITIONS.filter((p) => p.model === modelFilter)),
    [modelFilter],
  );

  const openReview = () => {
    const a = Number(amountA);
    const b = Number(amountB);
    if (!amountA.trim() || Number.isNaN(a) || a <= 0 || !amountB.trim() || Number.isNaN(b) || b <= 0) {
      setFormError("Enter a positive amount for both assets.");
      return;
    }
    setFormError(null);
    setReviewed(false);
    setReviewOpen(true);
  };

  const confirmAdd = async () => {
    setPosting(true);
    try {
      await fetch("/api/ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: "demo-add-liquidity-review",
          chainId: CHAIN_ID,
          sender: address ?? "no-scenario-address",
          status: "draft",
          detail: `Demo add-liquidity reviewed: ${amountA} + ${amountB} to ${pool}. No transaction was sent.`,
        }),
      });
    } catch {
      // Best-effort journal write; the demo note below still applies.
    }
    setPosting(false);
    setReviewed(true);
  };

  return (
    <div className="container page">
      <h1>Liquidity</h1>
      <p className="muted">
        Liquidity positions on {CHAIN_NAME} (chain {CHAIN_ID}). Positions below are{" "}
        <strong>DEMO sample data</strong> — not live chain data.
      </p>

      <h2>Models</h2>
      <CapabilityState
        title="ARL v1 — blocked by deployment"
        reason="The ARL v1 live deployment is not verified on GIWA Sepolia 91342 in this profile, so ARL v1 actions here are demo reviews only — no live liquidity is created, moved or removed."
        actionLabel="View operator capabilities"
        actionHref="/operator?tab=capabilities"
      />
      <CapabilityState
        title="ALMM — blocked by deployment"
        reason="The ALMM live deployment is not verified on GIWA Sepolia 91342 in this profile, so ALMM actions here are demo reviews only — no live liquidity is created, moved or removed."
        actionLabel="View operator capabilities"
        actionHref="/operator?tab=capabilities"
      />

      <h2>Positions</h2>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
        <div role="tablist" aria-label="Model filter" style={{ display: "flex", gap: 4 }}>
          {(["All", "ARL v1", "ALMM"] as ModelFilter[]).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={modelFilter === m}
              className={`btn btn-sm ${modelFilter === m ? "btn-primary" : ""}`}
              onClick={() => setModelFilter(m)}
            >
              {m}
            </button>
          ))}
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => { setFormOpen((v) => !v); setReviewed(false); }}>
          {formOpen ? "Close add-liquidity form" : "Add liquidity"}
        </button>
      </div>

      {formOpen ? (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>Add liquidity (DEMO review)</h3>
          <label className="field" htmlFor="liq-pool">Pool</label>
          <select id="liq-pool" className="select" value={pool} onChange={(e) => setPool(e.target.value as (typeof POOLS)[number])}>
            {POOLS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <div className="grid grid-2">
            <div>
              <label className="field" htmlFor="liq-a">Amount — first asset</label>
              <input id="liq-a" className="input" inputMode="decimal" value={amountA} onChange={(e) => setAmountA(e.target.value)} placeholder="e.g. 0.5" />
            </div>
            <div>
              <label className="field" htmlFor="liq-b">Amount — second asset</label>
              <input id="liq-b" className="input" inputMode="decimal" value={amountB} onChange={(e) => setAmountB(e.target.value)} placeholder="e.g. 18000" />
            </div>
          </div>
          <label className="field" htmlFor="liq-range">Range note</label>
          <textarea
            id="liq-range"
            className="textarea"
            rows={2}
            value={rangeNote}
            onChange={(e) => setRangeNote(e.target.value)}
            placeholder="e.g. Full range, or a narrow band around the current price."
          />
          <div className="field-hint">No live pool is touched. Reviewing records a labeled demo entry only.</div>
          {formError ? <p className="field-error">{formError}</p> : null}
          <div style={{ marginTop: 12 }}>
            <button className="btn btn-primary" onClick={openReview}>Review add-liquidity</button>
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          title={`No ${modelFilter} positions`}
          body={`There are no ${modelFilter} positions in this demo sample under the current filter.`}
          actionLabel="Show all models"
          actionHref="/liquidity"
        />
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Model</th>
                <th>Pool</th>
                <th>Position key</th>
                <th className="num">Principal (USD)</th>
                <th className="num">Fees (USD)</th>
                <th>Owner</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.key}>
                  <td><span className="badge badge-violet">{p.model}</span></td>
                  <td>{p.pool}</td>
                  <td className="mono small">{p.key}</td>
                  <td className="num">${formatNumber(p.principalUsd, 2)}</td>
                  <td className="num">${formatNumber(p.feesUsd, 2)}</td>
                  <td className="mono small">{shortAddress(p.owner)}</td>
                  <td>
                    <Link className="btn btn-sm" href={`/liquidity/${CHAIN_ID}/${encodeURIComponent(p.model)}/${p.key}`}>
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="small muted" style={{ marginTop: 12 }}>
        Principal and fee figures are DEMO sample values, not live pool data.
      </p>

      {reviewOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Review add liquidity"
          style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 100 }}
          onClick={() => setReviewOpen(false)}
        >
          <div className="card" style={{ maxWidth: 560, width: "100%", maxHeight: "90vh", overflow: "auto" }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Review add liquidity</h2>
            {reviewed ? (
              <>
                <div className="notice notice-green">
                  <strong>Demo add-liquidity reviewed — no transaction was sent.</strong>
                  <div className="small" style={{ marginTop: 4 }}>Recorded in the demo operations journal only. No liquidity was added and no signature was requested.</div>
                </div>
                <button className="btn btn-primary" onClick={() => { setReviewOpen(false); setFormOpen(false); }}>Done</button>
              </>
            ) : (
              <>
                <dl className="kv">
                  <dt>Pool</dt>
                  <dd>{pool}</dd>
                  <dt>Amounts</dt>
                  <dd>{amountA} + {amountB}</dd>
                  <dt>Range note</dt>
                  <dd>{rangeNote.trim() || "No range note given (full range assumed for the demo review)."}</dd>
                  <dt>Sender</dt>
                  <dd>{address ? <span className="mono">{address}</span> : "No scenario account selected"}</dd>
                  <dt>Costs</dt>
                  <dd>No gas — DEMO review only, no transaction is sent.</dd>
                  <dt>Chain</dt>
                  <dd>{CHAIN_NAME} ({CHAIN_ID})</dd>
                </dl>
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn btn-primary" disabled={posting} onClick={confirmAdd}>
                    {posting ? "Recording…" : "Confirm demo review"}
                  </button>
                  <button className="btn" onClick={() => setReviewOpen(false)}>Cancel</button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
