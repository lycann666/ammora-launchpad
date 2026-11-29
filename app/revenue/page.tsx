"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { DEMO_ACTIVITY, DEMO_REVENUE, type DemoRevenueRow } from "@/lib/demo-data";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { formatNumber, shortAddress } from "@/lib/amounts";
import { useScenario } from "@/components/ScenarioContext";
import { Metric } from "@/components/ui";

// Labeled demo source contracts — sample strings only, not live deployments.
const DEMO_SOURCE_CONTRACTS: Record<string, string> = {
  "Creator FeeVault": "0xFeeVaU1t000000000000000000000000000000000001 (demo contract — sample, not a live deployment)",
  "Partner fee": "0xPar7ner000000000000000000000000000000000001 (demo contract — sample, not a live deployment)",
  "LP fees — NORTH/WETH pool": "0xLpFee5000000000000000000000000000000000001 (demo contract — sample, not a live deployment)",
};

function zeroReason(row: DemoRevenueRow): string {
  if (row.claimable > 0) return "—";
  if (row.claimed > 0) {
    return `Zero because everything earned so far (${formatNumber(row.claimed, 2)} ${row.asset}) has already been claimed in this demo sample.`;
  }
  return "Zero because no earnings have been recorded for this row in this demo sample.";
}

async function postOps(body: Record<string, unknown>): Promise<void> {
  try {
    await fetch("/api/ops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    // Demo journal write failed — the review note below still explains the outcome.
  }
}

export default function RevenuePage() {
  const { scenario, address } = useScenario();
  const [sourceFilter, setSourceFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [assetFilter, setAssetFilter] = useState("all");
  const [reviewRow, setReviewRow] = useState<DemoRevenueRow | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [posting, setPosting] = useState(false);

  const sources = useMemo(() => Array.from(new Set(DEMO_REVENUE.map((r) => r.source))), []);
  const roles = useMemo(() => Array.from(new Set(DEMO_REVENUE.map((r) => r.role))), []);
  const assets = useMemo(() => Array.from(new Set(DEMO_REVENUE.map((r) => r.asset))), []);

  const filtered = useMemo(
    () =>
      DEMO_REVENUE.filter(
        (r) =>
          (sourceFilter === "all" || r.source === sourceFilter) &&
          (roleFilter === "all" || r.role === roleFilter) &&
          (assetFilter === "all" || r.asset === assetFilter),
      ),
    [sourceFilter, roleFilter, assetFilter],
  );

  // Totals are kept per asset. Different assets are never summed together —
  // no conversion rate is sourced for this demo sample.
  const totalsByAsset = useMemo(() => {
    const map = new Map<string, { claimable: number; claimed: number }>();
    for (const r of filtered) {
      const cur = map.get(r.asset) ?? { claimable: 0, claimed: 0 };
      cur.claimable += r.claimable;
      cur.claimed += r.claimed;
      map.set(r.asset, cur);
    }
    return Array.from(map.entries()).map(([asset, t]) => ({
      asset,
      claimable: t.claimable,
      claimed: t.claimed,
      earned: t.claimed + t.claimable,
    }));
  }, [filtered]);

  const claimHistory = DEMO_ACTIVITY.filter((a) => a.type === "claim");

  const confirmReview = async () => {
    if (!reviewRow) return;
    setPosting(true);
    await postOps({
      operation: "demo-claim-review",
      chainId: CHAIN_ID,
      sender: address ?? "no-scenario-address",
      status: "draft",
      detail: `Demo claim reviewed: ${formatNumber(reviewRow.claimable, 4)} ${reviewRow.asset} from ${reviewRow.source} (${reviewRow.launch}). No transaction was sent.`,
    });
    setPosting(false);
    setReviewed(true);
  };

  const closeDialog = () => {
    setReviewRow(null);
    setReviewed(false);
  };

  return (
    <div className="container page">
      <h1>Revenue</h1>
      <p className="muted">
        Creator and partner revenue entitlements on {CHAIN_NAME} (chain {CHAIN_ID}). All figures below are{" "}
        <strong>DEMO sample data</strong> — not live chain data.
      </p>
      <div className="notice notice-blue">
        Viewing as scenario <strong>{scenario}</strong>
        {address ? (
          <>
            {" "}· payout recipient (demo preview): <span className="mono">{shortAddress(address)}</span>
          </>
        ) : (
          <> · no scenario account selected, so no payout recipient is shown.</>
        )}
        <br />
        <span className="small">No wallet recipient is invented here. A claim pays the scenario account shown above.</span>
      </div>

      <h2>Totals by asset</h2>
      <p className="small muted">
        Earned = claimed + claimable, shown separately per asset. Assets are never summed without a sourced conversion.
      </p>
      <div className="grid grid-3">
        {totalsByAsset.map((t) => (
          <div className="card" key={t.asset}>
            <Metric label={`Earned (${t.asset})`} value={`${formatNumber(t.earned, 2)} ${t.asset}`} sub="Claimed + claimable (DEMO)" />
            <div style={{ display: "flex", gap: 18, marginTop: 10 }}>
              <Metric label="Claimed" value={`${formatNumber(t.claimed, 2)} ${t.asset}`} />
              <Metric label="Claimable" value={`${formatNumber(t.claimable, 2)} ${t.asset}`} />
            </div>
          </div>
        ))}
        {totalsByAsset.length === 0 ? (
          <div className="card">
            <Metric label="Earned" value="—" sub="No rows match the current filters" />
          </div>
        ) : null}
      </div>

      <h2>Entitlements</h2>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <label>
          <span className="small muted">Source</span>
          <select className="select" style={{ width: "auto" }} value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
            <option value="all">All sources</option>
            {sources.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="small muted">Role</span>
          <select className="select" style={{ width: "auto" }} value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="all">All roles</option>
            {roles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="small muted">Asset</span>
          <select className="select" style={{ width: "auto" }} value={assetFilter} onChange={(e) => setAssetFilter(e.target.value)}>
            <option value="all">All assets</option>
            {assets.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 32 }}>
          <div className="strong">No entitlements match these filters</div>
          <p className="muted small">Try a different source, role or asset.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Launch</th>
                <th>Source</th>
                <th>Source contract</th>
                <th>Chain</th>
                <th>Asset</th>
                <th>Entitlement authority</th>
                <th>Payout recipient</th>
                <th>Fee / split basis</th>
                <th className="num">Claimable</th>
                <th>Why zero / action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, i) => (
                <tr key={`${row.source}-${row.launch}-${i}`}>
                  <td>{row.launch}</td>
                  <td>{row.source}</td>
                  <td className="mono small">{DEMO_SOURCE_CONTRACTS[row.source] ?? "Demo contract — not a live deployment"}</td>
                  <td>{CHAIN_NAME} ({CHAIN_ID})</td>
                  <td>{row.asset}</td>
                  <td>{row.source} — demo entitlement record</td>
                  <td>{address ? <span className="mono">{shortAddress(address)}</span> : "No scenario account selected"}</td>
                  <td>Demo sample — fee split not verified on chain</td>
                  <td className="num">
                    {formatNumber(row.claimable, 4)} {row.asset}
                    <div className="small muted">raw-safe: {row.claimable.toFixed(4)} {row.asset}</div>
                  </td>
                  <td>
                    {row.claimable > 0 ? (
                      <button className="btn btn-sm btn-primary" onClick={() => setReviewRow(row)}>
                        Review claim
                      </button>
                    ) : (
                      <span className="small muted">{zeroReason(row)}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Payment history</h2>
      {claimHistory.length === 0 ? (
        <p className="muted small">No claim payments recorded in this demo sample.</p>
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
              {claimHistory.map((a) => (
                <tr key={a.id}>
                  <td>{a.time}</td>
                  <td>{a.token}</td>
                  <td>{a.detail}</td>
                  <td>
                    <span className={`badge ${a.status === "verified" ? "badge-green" : "badge-amber"}`}>{a.status} (DEMO)</span>
                  </td>
                  <td>
                    <Link href={`/transactions/${CHAIN_ID}/${a.hash}`}>View receipt</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p style={{ marginTop: 16 }}>
        <Link href="/activity">Back to Activity</Link>
      </p>

      {reviewRow ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Review claim"
          style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 100 }}
          onClick={closeDialog}
        >
          <div className="card" style={{ maxWidth: 560, width: "100%", maxHeight: "90vh", overflow: "auto" }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Review claim</h2>
            {reviewed ? (
              <>
                <div className="notice notice-green">
                  <strong>Demo claim reviewed — no transaction was sent.</strong>
                  <div className="small" style={{ marginTop: 4 }}>
                    This review was recorded in the demo operations journal only. No funds moved and no wallet signature was requested.
                  </div>
                </div>
                <button className="btn btn-primary" onClick={closeDialog}>Done</button>
              </>
            ) : (
              <>
                <dl className="kv">
                  <dt>Source</dt>
                  <dd>{reviewRow.source}</dd>
                  <dt>Launch</dt>
                  <dd>{reviewRow.launch}</dd>
                  <dt>Source contract</dt>
                  <dd className="mono small">{DEMO_SOURCE_CONTRACTS[reviewRow.source] ?? "Demo contract — not a live deployment"}</dd>
                  <dt>Sender</dt>
                  <dd>{address ? <span className="mono">{address}</span> : "No scenario account selected"}</dd>
                  <dt>Payout recipient</dt>
                  <dd>{address ? <span className="mono">{address}</span> : "No scenario account selected"}</dd>
                  <dt>Asset</dt>
                  <dd>{reviewRow.asset}</dd>
                  <dt>Amount</dt>
                  <dd>
                    {formatNumber(reviewRow.claimable, 4)} {reviewRow.asset}
                    <div className="small muted">raw-safe: {reviewRow.claimable.toFixed(4)} {reviewRow.asset}</div>
                  </dd>
                  <dt>Costs</dt>
                  <dd>No gas — DEMO review only, no transaction is sent.</dd>
                  <dt>Chain</dt>
                  <dd>{CHAIN_NAME} ({CHAIN_ID})</dd>
                </dl>
                <div className="notice notice-amber">
                  Confirming records a labeled demo entry only. It does not send a transaction, move funds, or request a signature.
                </div>
                <div style={{ display: "flex", gap: 10 }}>
                  <button className="btn btn-primary" disabled={posting || !address} onClick={confirmReview}>
                    {posting ? "Recording…" : "Confirm demo review"}
                  </button>
                  <button className="btn" onClick={closeDialog}>Cancel</button>
                </div>
                {!address ? <p className="field-error">Select a scenario account first — a claim needs a recipient.</p> : null}
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
