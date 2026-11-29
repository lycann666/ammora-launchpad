"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useWallet } from "@/lib/wallet";
import { CHAIN_ID, CHAIN_NAME, explorerAddress, explorerTx } from "@/lib/config";
import { formatNumber, formatUnits, shortAddress } from "@/lib/amounts";
import { EmptyState, Metric, PhaseBadge, PhaseProgress } from "@/components/ui";
import { TokenArt, tokenUrl } from "@/components/tokens";
import { progressPct, type LiveToken } from "@/lib/live";

const TABS = ["overview", "economics", "graduation", "revenue", "releases"] as const;
type Tab = (typeof TABS)[number];

function tabLabel(tab: Tab): string {
  return tab === "overview"
    ? "Overview"
    : tab === "economics"
      ? "Economics"
      : tab === "graduation"
        ? "Graduation"
        : tab === "revenue"
          ? "Revenue"
          : "Releases";
}

interface DiscoveredLock {
  lock: string;
  token: string;
  blockNumber: string;
  txHash: string;
}

function LaunchManagerInner() {
  const params = useParams<{ chainId: string; token: string }>();
  const searchParams = useSearchParams();
  const { state: walletState, sendTransaction } = useWallet();
  const rawTab = searchParams.get("tab") ?? "overview";
  const tab: Tab = (TABS as readonly string[]).includes(rawTab) ? (rawTab as Tab) : "overview";

  const [token, setToken] = useState<LiveToken | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locks, setLocks] = useState<DiscoveredLock[]>([]);
  const [claimable, setClaimable] = useState<string | null>(null);
  const [claimTx, setClaimTx] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [checkingClaim, setCheckingClaim] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [graduating, setGraduating] = useState(false);
  const [gradTx, setGradTx] = useState<string | null>(null);
  const [gradError, setGradError] = useState<string | null>(null);

  const chainIdNum = Number(params.chainId);
  const walletAddress = walletState.status === "connected" ? walletState.address : null;
  const isCreator = token !== null && walletAddress !== null && token.creator.toLowerCase() === walletAddress.toLowerCase();

  useEffect(() => {
    setLoading(true);
    fetch(`/api/token/${params.token}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || !json.ok) throw new Error(json.error || "Launch could not be read.");
        setToken(json.token as LiveToken);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Launch could not be read."))
      .finally(() => setLoading(false));
    fetch("/api/locks?window=50000")
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) {
          setLocks((j.locks as DiscoveredLock[]).filter((l) => l.token.toLowerCase() === String(params.token).toLowerCase()));
        }
      })
      .catch(() => undefined);
  }, [params.token]);

  if (loading) {
    return (
      <div className="container page">
        <p className="muted">Reading the launch live from GIWA Sepolia…</p>
      </div>
    );
  }

  if (!token || error) {
    return (
      <div className="container page">
        <h1>Launch not found</h1>
        <p className="muted">{error || `No live launch data for ${params.token} on chain ${params.chainId}.`}</p>
        <EmptyState
          title="Unknown launch"
          body="Check the address and chain — this app only knows GIWA Sepolia (chain 91342) launches from the Ammora factory."
          actionLabel="Browse launches"
          actionHref="/launches"
        />
      </div>
    );
  }

  const pct = progressPct(token);

  const checkClaim = async () => {
    if (!walletAddress) {
      setClaimError("Connect your wallet first — the claimable amount is checked for the connected caller.");
      return;
    }
    setCheckingClaim(true);
    setClaimError(null);
    try {
      const res = await fetch(`/api/curve/${token.curve}/claim-fees`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caller: walletAddress }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Claim check failed.");
      setClaimable(json.claimableRaw as string);
      setClaimTx(null);
      // stash the unsigned claim tx for the Claim button
      (window as unknown as { __claimTx?: unknown }).__claimTx = json.tx;
    } catch (e) {
      setClaimError(e instanceof Error ? e.message : "Claim check failed.");
    } finally {
      setCheckingClaim(false);
    }
  };

  const claim = async () => {
    const tx = (window as unknown as { __claimTx?: { to: string; data: string; value: string } }).__claimTx;
    if (!tx) {
      setClaimError("Check the claimable amount first.");
      return;
    }
    setClaiming(true);
    setClaimError(null);
    try {
      const hash = await sendTransaction({ to: tx.to, data: tx.data, value: tx.value === "0" ? "0x0" : `0x${BigInt(tx.value).toString(16)}` });
      setClaimTx(hash);
    } catch (e) {
      setClaimError(e instanceof Error ? e.message : "Claim failed.");
    } finally {
      setClaiming(false);
    }
  };

  const graduate = async () => {
    setGradError(null);
    if (!walletAddress) {
      setGradError("Connect your wallet first — graduation is a real transaction signed by your wallet.");
      return;
    }
    setGraduating(true);
    try {
      const res = await fetch(`/api/curve/${token.curve}/graduate`, { method: "POST" });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Could not plan graduation.");
      const hash = await sendTransaction({ to: json.planned.to, data: json.planned.data, value: json.planned.value === "0" ? "0x0" : `0x${BigInt(json.planned.value).toString(16)}` });
      setGradTx(hash);
    } catch (e) {
      setGradError(e instanceof Error ? e.message : "Graduation failed.");
    } finally {
      setGraduating(false);
    }
  };

  return (
    <div className="container page">
      <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
        <TokenArt token={token} size={64} />
        <div>
          <h1 style={{ margin: 0 }}>
            {token.name} ({token.symbol})
          </h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {token.description || "No description in the launch metadata."}
          </p>
        </div>
        <span style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          <PhaseBadge token={token} />
          <span className={`badge ${token.statusLabel === "Migrated" ? "badge-green" : token.statusLabel === "Ready to migrate" ? "badge-amber" : "badge-violet"}`}>{token.statusLabel}</span>
        </span>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <dl className="kv">
          <dt>Token address</dt>
          <dd className="mono" style={{ wordBreak: "break-all" }}>{token.address}</dd>
          <dt>Curve address</dt>
          <dd className="mono" style={{ wordBreak: "break-all" }}>{token.curve}</dd>
          <dt>Chain</dt>
          <dd>
            {CHAIN_NAME} · chain {CHAIN_ID}
            {chainIdNum !== CHAIN_ID ? (
              <span className="badge badge-amber" style={{ marginLeft: 8 }}>
                URL chain {chainIdNum} does not match {CHAIN_NAME}
              </span>
            ) : null}
          </dd>
          <dt>Creator</dt>
          <dd>
            <span className="mono small">{shortAddress(token.creator)}</span>{" "}
            <Link href={`/profile/${token.chainId}/${token.creator}`}>View profile</Link>
          </dd>
          <dt>Config</dt>
          <dd>Config #{token.configId}</dd>
        </dl>
      </div>

      <div className="notice notice-blue">
        <div className="strong">
          {isCreator ? "You are the creator of this launch" : walletAddress ? "You are not the creator of this launch" : "Connect your wallet to manage this launch"}
        </div>
        <p className="small" style={{ margin: "6px 0 0" }}>
          {isCreator
            ? "Migration and partner-fee claims below are real transactions signed by your wallet. Nothing is sent until you sign."
            : "Migration and claims are available to the launch creator (and, for graduation, to anyone with gas). Connect the creator wallet to claim partner fees."}
        </p>
      </div>

      <div className="tabs" role="tablist" aria-label="Launch manager sections">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/creator/${token.chainId}/${token.address}?tab=${t}`}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? "active" : ""}
          >
            {tabLabel(t)}
          </Link>
        ))}
      </div>

      {tab === "overview" ? (
        <div>
          <div className="grid grid-4">
            <div className="card"><Metric label="Quote reserve" value={`${formatNumber(token.quoteReserveWeth, 4)} WETH`} sub="Live curve reserve" /></div>
            <div className="card"><Metric label="Graduation target" value={`${formatNumber(token.targetWeth, 2)} WETH`} sub="Migration threshold" /></div>
            <div className="card"><Metric label="Progress" value={`${pct.toFixed(1)}%`} sub={token.statusLabel} /></div>
            <div className="card"><Metric label="Total supply" value={token.totalSupplyRaw ? formatUnits(BigInt(token.totalSupplyRaw), token.decimals, 0) : "—"} sub={`${token.decimals} decimals`} /></div>
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <PhaseProgress token={token} />
          </div>
          <h2>Links</h2>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link className="btn" href={tokenUrl(token)}>
              Open launch page
            </Link>
            <a className="btn" href={explorerAddress(token.address)} target="_blank" rel="noreferrer">
              Token on explorer
            </a>
            <a className="btn" href={explorerAddress(token.curve)} target="_blank" rel="noreferrer">
              Curve on explorer
            </a>
          </div>
          <p className="small muted" style={{ marginTop: 12 }}>
            All figures on this page are live chain data at block {token.blockNumber}.
          </p>
        </div>
      ) : null}

      {tab === "economics" ? (
        <div>
          <div className="grid grid-3">
            <div className="card"><Metric label="Total supply" value={token.totalSupplyRaw ? formatUnits(BigInt(token.totalSupplyRaw), token.decimals, 0) : "—"} sub={`${token.decimals} decimals`} /></div>
            <div className="card"><Metric label="Quote reserve" value={`${formatNumber(token.quoteReserveWeth, 2)} WETH`} sub="On the curve" /></div>
            <div className="card"><Metric label="Graduation target" value={`${formatNumber(token.targetWeth, 2)} WETH`} sub="Migration quote threshold" /></div>
          </div>
          <div className="notice" style={{ marginTop: 16 }}>
            <div className="strong">Fee split note</div>
            <p className="small" style={{ margin: "6px 0 0" }}>
              The creator share is a share of non-protocol fees collected by the launch — it is not a share of trading
              volume, and it is not a share of the token supply. Fee amounts appear under the Revenue tab; they are
              never added to market value.
            </p>
          </div>
        </div>
      ) : null}

      {tab === "graduation" ? (
        <div>
          <div className="card">
            <PhaseProgress token={token} />
            <p style={{ marginTop: 12 }}>
              <span className={`badge ${token.statusLabel === "Migrated" ? "badge-green" : token.statusLabel === "Ready to migrate" ? "badge-amber" : "badge-violet"}`}>{token.statusLabel}</span>{" "}
              <span className="small muted">
                {token.statusLabel === "Migrated"
                  ? "This launch has graduated and migrated to its AMM pool."
                  : pct >= 100
                    ? "Target reached. Migration is a separate step."
                    : "This launch is still on its bonding curve."}
              </span>
            </p>
            <dl className="kv" style={{ marginTop: 12 }}>
              <dt>Current reserve</dt>
              <dd>{formatNumber(token.quoteReserveWeth, 2)} WETH</dd>
              <dt>Target</dt>
              <dd>{formatNumber(token.targetWeth, 2)} WETH</dd>
              <dt>Remaining</dt>
              <dd>{formatNumber(Math.max(0, token.targetWeth - token.quoteReserveWeth), 2)} WETH</dd>
            </dl>
          </div>

          {token.statusLabel === "Migrated" && token.canonicalPool !== "0x0000000000000000000000000000000000000000" ? (
            <div className="notice notice-green" style={{ marginTop: 16 }}>
              <div className="strong">Graduated — canonical pool</div>
              <p className="small" style={{ margin: "6px 0 0" }}>
                Pool address:{" "}
                <a href={explorerAddress(token.canonicalPool)} target="_blank" rel="noreferrer">
                  <span className="mono">{token.canonicalPool}</span>
                </a>
              </p>
            </div>
          ) : pct >= 100 ? (
            <div style={{ marginTop: 16 }}>
              <button className="btn btn-primary" onClick={() => void graduate()} disabled={graduating}>
                {graduating ? "Planning…" : "Migrate to pool (graduate)"}
              </button>
              {gradError ? <div className="notice notice-red" style={{ marginTop: 10 }}>{gradError}</div> : null}
              {gradTx ? (
                <div className="notice notice-green" style={{ marginTop: 10 }}>
                  Graduation transaction sent: <a className="mono small" href={explorerTx(gradTx)} target="_blank" rel="noreferrer">{shortAddress(gradTx)}</a>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "revenue" ? (
        <div>
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Partner pool-creation fee</h2>
            <p className="small muted">
              The claimable amount is read live from the curve for the connected wallet. Only the entitled caller
              (the Config&apos;s partner recipient) can claim. No amount is shown until the check runs.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button className="btn" onClick={() => void checkClaim()} disabled={checkingClaim || !walletAddress}>
                {checkingClaim ? "Checking…" : "Check claimable"}
              </button>
              <button className="btn btn-primary" onClick={() => void claim()} disabled={claiming || claimable === null || claimable === "0"}>
                {claiming ? "Waiting for wallet…" : "Claim"}
              </button>
            </div>
            {claimable !== null ? (
              <p style={{ marginTop: 12 }}>
                Claimable: <strong>{formatUnits(BigInt(claimable), 18, 6)} WETH</strong>
                {claimable === "0" ? " — nothing claimable for this caller right now." : ""}
              </p>
            ) : null}
            {claimError ? <div className="notice notice-red">{claimError}</div> : null}
            {claimTx ? (
              <div className="notice notice-green">
                Claim transaction sent: <a className="mono small" href={explorerTx(claimTx)} target="_blank" rel="noreferrer">{shortAddress(claimTx)}</a>
              </div>
            ) : null}
          </div>
          <p className="small muted" style={{ marginTop: 10 }}>
            Revenue is fee income for the creator/partner role. It is kept separate from the token&apos;s market value
            and from holdings. Creator FeeVault claims beyond the partner pool-creation fee need the entitled caller
            and are checked per launch.
          </p>
        </div>
      ) : null}

      {tab === "releases" ? (
        <div>
          {locks.length === 0 ? (
            <EmptyState
              title="No releases for this launch"
              body="No TokenLock locks for this token were found in the scanned range (last 50,000 blocks)."
              actionLabel="Open Releases"
              actionHref="/vesting"
            />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr><th>Lock</th><th>Created block</th><th>Transaction</th><th></th></tr>
                </thead>
                <tbody>
                  {locks.map((l) => (
                    <tr key={l.lock}>
                      <td className="mono small">{shortAddress(l.lock)}</td>
                      <td>{l.blockNumber}</td>
                      <td>
                        <a href={explorerTx(l.txHash)} target="_blank" rel="noreferrer" className="mono small">{shortAddress(l.txHash)}</a>
                      </td>
                      <td>
                        <Link className="btn btn-sm" href={`/vesting/${CHAIN_ID}/${l.lock}`}>
                          Open lock
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export default function LaunchManagerPage() {
  return (
    <Suspense fallback={<div className="container page"><p className="muted">Loading launch…</p></div>}>
      <LaunchManagerInner />
    </Suspense>
  );
}
