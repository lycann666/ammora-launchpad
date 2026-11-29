"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CHAIN_ID, CHAIN_NAME, explorerTx } from "@/lib/config";
import { formatUnits, shortAddress } from "@/lib/amounts";
import { useWallet } from "@/lib/wallet";
import { EmptyState } from "@/components/ui";
import type { LiveToken } from "@/lib/live";

interface FeeRow {
  token: LiveToken;
  claimableRaw: string | null;
  error: string | null;
  checked: boolean;
}

export default function RevenuePage() {
  const { state: walletState, connect, sendTransaction } = useWallet();
  const walletAddress = walletState.status === "connected" ? walletState.address : null;
  const [launches, setLaunches] = useState<LiveToken[]>([]);
  const [rows, setRows] = useState<FeeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [claimTx, setClaimTx] = useState<Record<string, string>>({});
  const [claimError, setClaimError] = useState<string | null>(null);

  useEffect(() => {
    if (!walletAddress) {
      setLaunches([]);
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch("/api/tokens?window=50000")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || !json.ok) throw new Error(json.error || "Launch scan failed.");
        const mine = (json.tokens as LiveToken[]).filter(
          (t) => t.creator.toLowerCase() === walletAddress.toLowerCase(),
        );
        setLaunches(mine);
        setRows(mine.map((token) => ({ token, claimableRaw: null, error: null, checked: false })));
        // Check the partner pool-creation fee claimable for each launch.
        const checks = await Promise.all(
          mine.map(async (token): Promise<FeeRow> => {
            try {
              const res = await fetch(`/api/curve/${token.curve}/claim-fees`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ caller: walletAddress }),
              });
              const j = await res.json();
              if (!j.ok) return { token, claimableRaw: null, error: j.error || "Fee check failed.", checked: true };
              return { token, claimableRaw: j.claimableRaw as string, error: null, checked: true };
            } catch (e) {
              return { token, claimableRaw: null, error: e instanceof Error ? e.message : "Fee check failed.", checked: true };
            }
          }),
        );
        setRows(checks);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Launch scan failed."))
      .finally(() => setLoading(false));
  }, [walletAddress]);

  const claim = async (row: FeeRow) => {
    if (!walletAddress) return;
    setClaiming(row.token.curve);
    setClaimError(null);
    try {
      const res = await fetch(`/api/curve/${row.token.curve}/claim-fees`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caller: walletAddress }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Could not plan the claim.");
      const hash = await sendTransaction({ to: json.tx.to, data: json.tx.data, value: "0x0" });
      setClaimTx((prev) => ({ ...prev, [row.token.curve]: hash }));
    } catch (e) {
      setClaimError(e instanceof Error ? e.message : "Claim failed.");
    } finally {
      setClaiming(null);
    }
  };

  const totalClaimable = rows.reduce((sum, r) => sum + (r.claimableRaw ? BigInt(r.claimableRaw) : 0n), 0n);

  return (
    <div className="container page">
      <h1>Revenue</h1>
      <p className="muted">
        Creator and partner fees from your launches on {CHAIN_NAME} (chain {CHAIN_ID}). The claimable amount for each
        launch is read live from its curve contract. Fees are paid in WETH.
      </p>

      {!walletAddress ? (
        <div className="notice notice-blue">
          <div className="strong">Connect your wallet to see revenue from your launches</div>
          <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={() => void connect()}>Connect wallet</button>
        </div>
      ) : loading ? (
        <p className="muted">Scanning your launches and checking claimable fees…</p>
      ) : error ? (
        <div className="notice notice-red">{error}</div>
      ) : launches.length === 0 ? (
        <EmptyState
          title="No launches created by this wallet"
          body="Revenue comes from launches you created. Create a launch first — its partner pool-creation fee appears here once the launch graduates."
        />
      ) : (
        <>
          <div className="grid grid-2" style={{ marginBottom: 16 }}>
            <div className="card">
              <div className="strong">Total claimable (WETH)</div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>{formatUnits(totalClaimable, 18, 4)} WETH</div>
              <p className="small muted" style={{ marginBottom: 0 }}>
                Sum of live claimable partner fees across your launches. A zero means nothing is claimable yet — fees
                become claimable when a launch graduates.
              </p>
            </div>
            <div className="card">
              <div className="strong">Your launches</div>
              <div style={{ fontSize: 24, fontWeight: 700 }}>{launches.length}</div>
              <p className="small muted" style={{ marginBottom: 0 }}>Launches created by the connected wallet in the scanned range.</p>
            </div>
          </div>

          {claimError ? <div className="notice notice-red">{claimError}</div> : null}

          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Launch</th><th>Curve</th><th className="num">Claimable (WETH)</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.token.address}>
                    <td>
                      <div className="strong">{row.token.name} ({row.token.symbol})</div>
                      <div className="mono small muted">{shortAddress(row.token.address)}</div>
                    </td>
                    <td className="mono small">{shortAddress(row.token.curve)}</td>
                    <td className="num">
                      {!row.checked ? "Checking…" : row.claimableRaw === null ? "—" : `${formatUnits(BigInt(row.claimableRaw), 18, 4)}`}
                    </td>
                    <td>
                      {row.error ? <span className="badge badge-amber">Check failed</span> : row.claimableRaw && BigInt(row.claimableRaw) > 0n ? <span className="badge badge-green">Claimable</span> : <span className="badge">Not claimable yet</span>}
                      {row.error ? <div className="small muted">{row.error}</div> : null}
                      {claimTx[row.token.curve] ? (
                        <div className="small">
                          <a className="mono" href={explorerTx(claimTx[row.token.curve])} target="_blank" rel="noreferrer">
                            {shortAddress(claimTx[row.token.curve])}
                          </a>
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-primary"
                        disabled={!row.claimableRaw || BigInt(row.claimableRaw) <= 0n || claiming === row.token.curve}
                        onClick={() => void claim(row)}
                      >
                        {claiming === row.token.curve ? "Waiting for wallet…" : "Claim"}
                      </button>
                      <div style={{ marginTop: 6 }}>
                        <Link className="btn btn-sm" href={`/creator/${CHAIN_ID}/${row.token.address}`}>Manage</Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small muted">
            The partner pool-creation fee is claimed from the launch curve itself. Claiming is a real transaction
            signed by your wallet. Protocol fees are not shown: the SDK&apos;s V4 curve client has no
            planClaimProtocolPoolCreationFee, so a protocol-fee claim cannot be built here.
          </p>
        </>
      )}
    </div>
  );
}
