"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { CHAIN_ID, CHAIN_NAME, explorerAddress, explorerTx } from "@/lib/config";
import { formatNumber, formatUnits, shortAddress } from "@/lib/amounts";
import { useWallet } from "@/lib/wallet";
import { Metric } from "@/components/ui";

interface LockState {
  lock: string;
  creator: string;
  recipient: string;
  token: string;
  totalAmount: string;
  totalClaimed: string;
  totalRefunded: string;
  vestedAmount: string;
  claimable: string;
  vestingStartTime: string;
  cliffTime: string;
  endTime: string;
  frequency: string;
  cliffUnlockAmount: string;
  amountPerPeriod: string;
  numberOfPeriods: number;
  cancelled: boolean;
  completed: boolean;
  blockNumber: string;
}

function fmtDate(ts: string): string {
  const n = Number(ts);
  if (!n) return "—";
  return new Date(n * 1000).toISOString().slice(0, 10);
}

export default function LockDetailPage({ params }: { params: Promise<{ chainId: string; lock: string }> }) {
  const { chainId, lock: lockId } = use(params);
  const { state: walletState, sendTransaction } = useWallet();
  const [lock, setLock] = useState<LockState | null>(null);
  const [tokenMeta, setTokenMeta] = useState<{ symbol: string; decimals: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimTx, setClaimTx] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(0);

  const walletAddress = walletState.status === "connected" ? walletState.address : null;

  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  const load = () => {
    setLoading(true);
    setError(null);
    fetch(`/api/lock/${lockId}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || !json.ok) throw new Error(json.error || "Lock could not be read.");
        setLock(json.lock as LockState);
        return json.lock.token as string;
      })
      .then((tokenAddr) =>
        fetch(`/api/token/${tokenAddr}`)
          .then((r) => r.json())
          .then((j) => {
            if (j.ok) setTokenMeta({ symbol: j.token.symbol, decimals: j.token.decimals });
          })
          .catch(() => undefined),
      )
      .catch((e) => setError(e instanceof Error ? e.message : "Lock could not be read."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lockId]);

  const chainOk = Number(chainId) === CHAIN_ID;
  const decimals = tokenMeta?.decimals ?? 18;
  const symbol = tokenMeta?.symbol ?? "tokens";

  if (!chainOk) {
    return (
      <div className="container page">
        <h1>Lock not found</h1>
        <p className="muted">This lock is not on chain {chainId}. Locks in this profile live on {CHAIN_NAME} ({CHAIN_ID}).</p>
        <Link className="btn" href="/vesting">Back to Vesting</Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container page">
        <p className="muted">Reading the lock live from GIWA Sepolia…</p>
      </div>
    );
  }

  if (!lock || error) {
    return (
      <div className="container page">
        <h1>Lock not found</h1>
        <p className="muted">{error || `No TokenLock with address ${lockId} could be read.`}</p>
        <Link className="btn" href="/vesting">Back to Vesting</Link>
      </div>
    );
  }

  const isRecipient = !!walletAddress && lock.recipient.toLowerCase() === walletAddress.toLowerCase();
  const claimable = BigInt(lock.claimable);
  const total = BigInt(lock.totalAmount);
  const vested = BigInt(lock.vestedAmount);
  const claimed = BigInt(lock.totalClaimed);
  const remaining = total - claimed;
  const status = lock.cancelled ? "Cancelled" : lock.completed ? "Complete" : claimable > 0n ? "Claimable" : "Before cliff / vesting";

  const start = Number(lock.vestingStartTime) * 1000;
  const end = Number(lock.endTime) * 1000;
  const cliff = Number(lock.cliffTime) * 1000;
  const cliffPct = end > start ? Math.min(100, Math.max(0, ((cliff - start) / (end - start)) * 100)) : 0;
  const vestedPct = total > 0n ? Math.min(100, Number((vested * 10000n) / total) / 100) : 0;
  const nowPct = nowMs > 0 && end > start ? Math.min(100, Math.max(0, ((nowMs - start) / (end - start)) * 100)) : 0;

  const claim = async () => {
    if (!walletAddress) {
      setClaimError("Connect the recipient wallet first.");
      return;
    }
    setClaiming(true);
    setClaimError(null);
    try {
      const res = await fetch(`/api/lock/${lockId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Could not plan the claim.");
      const hash = await sendTransaction({ to: json.tx.to, data: json.tx.data, value: "0x0" });
      setClaimTx(hash);
      load();
    } catch (e) {
      setClaimError(e instanceof Error ? e.message : "Claim failed.");
    } finally {
      setClaiming(false);
    }
  };

  return (
    <div className="container page">
      <p className="small muted">
        <Link href="/vesting">Vesting</Link> · {CHAIN_NAME} ({CHAIN_ID})
      </p>
      <h1>
        {symbol} release lock
      </h1>
      <p className="muted">
        Lock <a className="mono" href={explorerAddress(lock.lock)} target="_blank" rel="noreferrer">{lock.lock}</a> ·{" "}
        <span className={`badge ${claimable > 0n ? "badge-green" : lock.completed ? "badge-violet" : "badge-amber"}`}>{status}</span>
      </p>

      {!walletAddress ? (
        <div className="notice notice-blue">Connect your wallet to check whether you can claim from this lock.</div>
      ) : !isRecipient ? (
        <div className="notice notice-amber">
          <strong>Viewing as a different account.</strong>
          <div className="small" style={{ marginTop: 4 }}>
            You are connected as <span className="mono">{shortAddress(walletAddress)}</span>, but this lock pays{" "}
            <span className="mono">{shortAddress(lock.recipient)}</span>. You can inspect the schedule, but you cannot claim from it.
          </div>
        </div>
      ) : null}

      <div className="card">
        <dl className="kv">
          <dt>Token</dt>
          <dd><a className="mono small" href={explorerAddress(lock.token)} target="_blank" rel="noreferrer">{lock.token}</a> ({symbol})</dd>
          <dt>Creator</dt>
          <dd className="mono">{lock.creator}</dd>
          <dt>Recipient</dt>
          <dd className="mono">{lock.recipient}</dd>
          <dt>Schedule</dt>
          <dd>Start {fmtDate(lock.vestingStartTime)} · Cliff {fmtDate(lock.cliffTime)} · End {fmtDate(lock.endTime)}</dd>
          <dt>Frequency</dt>
          <dd>{lock.frequency} seconds per period · {lock.numberOfPeriods} periods · {formatUnits(BigInt(lock.amountPerPeriod), decimals, 2)} {symbol} per period · cliff unlock {formatUnits(BigInt(lock.cliffUnlockAmount), decimals, 2)} {symbol}</dd>
        </dl>
      </div>

      <h2>Funded schedule timeline</h2>
      <div className="card">
        <div style={{ position: "relative", height: 12, background: "var(--bg-soft)", borderRadius: 999, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${vestedPct}%`, background: "var(--accent)" }} />
          <div style={{ position: "absolute", left: `${cliffPct}%`, top: 0, bottom: 0, width: 2, background: "var(--warning)" }} />
          {nowMs > 0 ? (
            <div style={{ position: "absolute", left: `${nowPct}%`, top: 0, bottom: 0, width: 2, background: "var(--text-strong)" }} />
          ) : null}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 6 }}>
          <span>Start {fmtDate(lock.vestingStartTime)}</span>
          <span>Cliff {fmtDate(lock.cliffTime)}</span>
          <span>End {fmtDate(lock.endTime)}</span>
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>
          Violet = vested portion ({vestedPct.toFixed(1)}%). Amber line = cliff. Dark line = today.
        </p>
      </div>

      <h2>Current totals</h2>
      <div className="grid grid-4">
        <div className="card"><Metric label="Total" value={`${formatUnits(total, decimals, 2)} ${symbol}`} /></div>
        <div className="card"><Metric label="Vested" value={`${formatUnits(vested, decimals, 2)} ${symbol}`} /></div>
        <div className="card"><Metric label="Claimed" value={`${formatUnits(claimed, decimals, 2)} ${symbol}`} /></div>
        <div className="card"><Metric label="Claimable" value={`${formatUnits(claimable, decimals, 2)} ${symbol}`} /></div>
      </div>
      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card"><Metric label="Remaining (unclaimed)" value={`${formatUnits(remaining, decimals, 2)} ${symbol}`} /></div>
        <div className="card"><Metric label="Block" value={lock.blockNumber} sub="Read at this block" /></div>
      </div>

      <h2>Claim</h2>
      {claimTx ? (
        <div className="notice notice-green">
          Claim transaction sent: <a className="mono small" href={explorerTx(claimTx)} target="_blank" rel="noreferrer">{shortAddress(claimTx)}</a>
        </div>
      ) : null}
      {claimError ? <div className="notice notice-red">{claimError}</div> : null}
      <button className="btn btn-primary" disabled={!isRecipient || claimable <= 0n || claiming} onClick={() => void claim()}>
        {claiming ? "Waiting for wallet…" : `Claim ${formatUnits(claimable, decimals, 2)} ${symbol}`}
      </button>
      {!isRecipient ? <p className="field-hint">Only the recipient wallet can claim from this lock.</p> : null}
      {isRecipient && claimable <= 0n ? <p className="field-hint">Nothing is claimable right now — the next release has not vested yet.</p> : null}
    </div>
  );
}
