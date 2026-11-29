"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CHAIN_ID, CHAIN_NAME, explorerAddress } from "@/lib/config";
import { shortAddress } from "@/lib/amounts";
import { useWallet } from "@/lib/wallet";
import { EmptyState } from "@/components/ui";
import { TOKEN_LOCK_FACTORY as LOCK_FACTORY } from "@/lib/sdk-adapters";

interface DiscoveredLock {
  lock: string;
  token: string;
  creator: string;
  recipient: string;
  totalAmount: string;
  blockNumber: string;
  txHash: string;
}

export default function VestingPage() {
  const { state: walletState, connect } = useWallet();
  const walletAddress = walletState.status === "connected" ? walletState.address : null;
  const [locks, setLocks] = useState<DiscoveredLock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scanNote, setScanNote] = useState("");
  const [lookup, setLookup] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/locks?window=50000")
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || !json.ok) throw new Error(json.error || "Lock scan failed.");
        setLocks(json.locks as DiscoveredLock[]);
        setScanNote(`Scanned blocks ${json.fromBlock}–${json.toBlock} · head block ${json.blockNumber}.`);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Lock scan failed."))
      .finally(() => setLoading(false));
  }, []);

  const mine = walletAddress
    ? locks.filter((l) => l.recipient.toLowerCase() === walletAddress.toLowerCase())
    : [];

  const openLookup = () => {
    if (!/^0x[0-9a-fA-F]{40}$/.test(lookup.trim())) {
      setLookupError("Enter a valid lock contract address (0x + 40 hex characters).");
      return;
    }
    setLookupError(null);
    window.location.href = `/vesting/${CHAIN_ID}/${lookup.trim()}`;
  };

  return (
    <div className="container page">
      <h1>Vesting</h1>
      <p className="muted">
        Token release schedules on {CHAIN_NAME} (chain {CHAIN_ID}), read live from the real TokenLock
        deployment. Factory: <a className="mono small" href={explorerAddress(LOCK_FACTORY)} target="_blank" rel="noreferrer">{shortAddress(LOCK_FACTORY)}</a>
      </p>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Open a lock by address</h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input
            className="input mono"
            style={{ flex: "1 1 320px" }}
            placeholder="0x… (TokenLock contract address)"
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") openLookup(); }}
          />
          <button className="btn btn-primary" onClick={openLookup}>Open lock</button>
        </div>
        {lookupError ? <p className="field-error">{lookupError}</p> : null}
        <p className="small muted" style={{ marginBottom: 0 }}>
          Any TokenLock created by the factory can be opened directly — its vesting, claimed and claimable amounts are read live.
        </p>
      </div>

      {loading ? (
        <p className="muted">Scanning for TokenLock contracts…</p>
      ) : error ? (
        <div className="notice notice-red">{error}</div>
      ) : (
        <>
          <h2>My receivable locks ({mine.length})</h2>
          {!walletAddress ? (
            <div className="notice notice-blue">
              <div className="strong">Connect your wallet to see locks payable to you</div>
              <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={() => void connect()}>Connect wallet</button>
            </div>
          ) : mine.length === 0 ? (
            <EmptyState
              title="No locks payable to you"
              body="No TokenLock in the scanned range names your wallet as recipient."
            />
          ) : (
            <LockTable locks={mine} />
          )}

          <h2>All locks found ({locks.length})</h2>
          {locks.length === 0 ? (
            <EmptyState
              title="No locks found in the scanned range"
              body="No TokenLockCreated events were found in the last 50,000 blocks. Older locks outside the range are not shown — open one directly by address above."
            />
          ) : (
            <LockTable locks={locks} />
          )}
          <p className="small muted">{scanNote}</p>
          <p className="small muted">
            Creating a new release uses the TokenLock factory and is a real transaction signed by your wallet.
            The create-release flow is operator-guided — see the lock detail page for the factory address and the
            SDK&apos;s TokenLock create plan.
          </p>
        </>
      )}
    </div>
  );
}

function LockTable({ locks }: { locks: DiscoveredLock[] }) {
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>
            <th>Lock</th><th>Token</th><th>Recipient</th><th className="num">Total (raw)</th><th>Created block</th><th></th>
          </tr>
        </thead>
        <tbody>
          {locks.map((l) => (
            <tr key={l.lock}>
              <td className="mono small">{shortAddress(l.lock)}</td>
              <td className="mono small">{shortAddress(l.token)}</td>
              <td className="mono small">{shortAddress(l.recipient)}</td>
              <td className="num">{l.totalAmount}</td>
              <td>{l.blockNumber}</td>
              <td>
                <Link className="btn btn-sm" href={`/vesting/${CHAIN_ID}/${l.lock}`}>Lock detail</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
