"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { explorerTx } from "@/lib/config";
import { useWallet } from "@/lib/wallet";
import { EmptyState } from "@/components/ui";

type ActivityType = "trade" | "launch" | "claim" | "liquidity" | "other";
type ActivityStatus = "verified" | "pending" | "reverted" | "other";

interface UnifiedRow {
  id: string;
  type: ActivityType;
  status: ActivityStatus;
  statusRaw: string;
  time: string;
  detail: string;
  token?: string;
  hash: string | null;
  source: "chain" | "journal";
  operation: string;
  sender?: string;
}

interface JournalEntryShape {
  id: string;
  operation: string;
  chainId: number;
  sender: string;
  hash: string | null;
  status: string;
  detail: string;
  createdAt: string;
  updatedAt: string;
}

interface ChainRow {
  kind: string;
  blockNumber: string;
  txHash: string;
  token?: string;
  detail: string;
}

const REAL_HASH = /^0x[0-9a-fA-F]{64}$/;

function isRealHash(hash: string | null): hash is string {
  return hash !== null && REAL_HASH.test(hash);
}

function journalType(operation: string): ActivityType {
  const op = operation.toLowerCase();
  if (op.includes("launch") || op.includes("create")) return "launch";
  if (op.includes("claim")) return "claim";
  if (op.includes("liquid") || op.includes("add") || op.includes("remove")) return "liquidity";
  if (op.includes("buy") || op.includes("sell") || op.includes("trade") || op.includes("swap"))
    return "trade";
  return "other";
}

function journalStatus(status: string): ActivityStatus {
  if (status === "verified") return "verified";
  if (status === "reverted" || status === "rejected") return "reverted";
  if (
    status === "pending" ||
    status === "submitted" ||
    status === "confirming" ||
    status === "awaiting-signature" ||
    status === "draft"
  )
    return "pending";
  return "other";
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().slice(0, 16).replace("T", " ");
}

function ActivityInner() {
  const { state: walletState, connect } = useWallet();
  const walletAddress = walletState.status === "connected" ? walletState.address : null;
  const [typeFilter, setTypeFilter] = useState<"all" | ActivityType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | ActivityStatus>("all");
  const [journal, setJournal] = useState<JournalEntryShape[]>([]);
  const [chainRows, setChainRows] = useState<ChainRow[]>([]);
  const [scanNote, setScanNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selected, setSelected] = useState<UnifiedRow | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setRefreshing(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/ops", { cache: "no-store" });
      if (!res.ok) throw new Error(`Journal request failed (${res.status})`);
      const data = (await res.json()) as { entries?: JournalEntryShape[] };
      setJournal(Array.isArray(data.entries) ? data.entries : []);
      if (walletAddress) {
        const chainRes = await fetch(`/api/activity?address=${walletAddress}&window=10000`);
        const chainJson = await chainRes.json();
        if (chainJson.ok) {
          setChainRows(chainJson.rows as ChainRow[]);
          setScanNote(`Chain scan: blocks ${chainJson.fromBlock}–${chainJson.toBlock}. No activity in the scanned range means exactly that — older activity outside the range is not shown.`);
        } else {
          setFetchError(chainJson.error || "Chain activity scan failed.");
        }
      } else {
        setChainRows([]);
      }
      setRefreshedAt(new Date().toISOString());
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : "Could not load activity.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [walletAddress]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const rows: UnifiedRow[] = useMemo(() => {
    const fromChain: UnifiedRow[] = chainRows.map((a) => ({
      id: `${a.txHash}-${a.blockNumber}`,
      type: a.kind === "launch-created" ? "launch" : a.kind === "transfer" ? "trade" : "other",
      status: "verified",
      statusRaw: "verified",
      time: `Block ${a.blockNumber}`,
      detail: a.detail,
      token: a.token,
      hash: a.txHash,
      source: "chain",
      operation: a.kind,
    }));
    const fromJournal: UnifiedRow[] = journal.map((j) => ({
      id: j.id,
      type: journalType(j.operation),
      status: journalStatus(j.status),
      statusRaw: j.status,
      time: formatTime(j.createdAt),
      detail: j.detail || j.operation,
      hash: j.hash,
      source: "journal",
      operation: j.operation,
      sender: j.sender,
    }));
    return [...fromChain, ...fromJournal].sort((a, b) => (a.time < b.time ? 1 : a.time > b.time ? -1 : 0));
  }, [chainRows, journal]);

  const filtered = rows.filter(
    (r) =>
      (typeFilter === "all" || r.type === typeFilter) &&
      (statusFilter === "all" || r.status === statusFilter),
  );

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "activity.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusBadge = (status: ActivityStatus): string =>
    status === "verified"
      ? "badge badge-green"
      : status === "pending"
        ? "badge badge-amber"
        : status === "reverted"
          ? "badge badge-red"
          : "badge";

  return (
    <div className="container page">
      <h1>Activity</h1>
      <p className="muted">
        Live chain events for your connected wallet (bounded scan) plus your local operation journal.
        Chain rows are labelled “Chain”; journal entries are labelled “Journal”.
      </p>

      {!walletAddress ? (
        <div className="notice notice-blue">
          <div className="strong">Connect your wallet to see its chain activity</div>
          <p className="small" style={{ margin: "6px 0 10px" }}>
            The journal below still shows operations submitted through this app. Chain events need a wallet address.
          </p>
          <button className="btn btn-primary" onClick={() => void connect()}>Connect wallet</button>
        </div>
      ) : null}

      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "end",
          margin: "14px 0",
        }}
      >
        <div>
          <label className="field" style={{ marginTop: 0 }} htmlFor="type-filter">
            Type
          </label>
          <select
            id="type-filter"
            className="select"
            style={{ width: "auto" }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "all" | ActivityType)}
          >
            <option value="all">All types</option>
            <option value="trade">Trade</option>
            <option value="launch">Launch</option>
            <option value="claim">Claim</option>
            <option value="liquidity">Liquidity</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className="field" style={{ marginTop: 0 }} htmlFor="status-filter">
            Status
          </label>
          <select
            id="status-filter"
            className="select"
            style={{ width: "auto" }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | ActivityStatus)}
          >
            <option value="all">All statuses</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending</option>
            <option value="reverted">Reverted</option>
            <option value="other">Other</option>
          </select>
        </div>
        <button className="btn" onClick={() => void fetchAll()} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh status"}
        </button>
        <button className="btn" onClick={exportJson}>
          Export JSON
        </button>
        {refreshedAt ? (
          <span className="small muted">Refreshed {formatTime(refreshedAt)} UTC</span>
        ) : null}
      </div>

      {fetchError ? (
        <div className="notice notice-amber">
          <div className="strong">Activity could not be fully loaded</div>
          <p className="small" style={{ margin: "6px 0 0" }}>{fetchError}</p>
        </div>
      ) : null}

      {loading ? (
        <p className="muted">Loading activity…</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No activity matches"
          body={walletAddress ? "No chain events for this wallet in the scanned range and no matching journal entries. Try a different filter." : "No journal entries match. Connect your wallet to see its chain activity."}
          actionLabel="Browse launches"
          actionHref="/launches"
        />
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Time</th>
                <th>Type</th>
                <th>Detail</th>
                <th>Source</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={`${r.source}-${r.id}`}>
                  <td className="small">{r.time}</td>
                  <td>{r.type}</td>
                  <td style={{ whiteSpace: "normal", minWidth: 260 }}>{r.detail}</td>
                  <td>
                    <span className={`badge ${r.source === "journal" ? "badge-violet" : "badge-green"}`}>
                      {r.source === "journal" ? "Journal" : "Chain"}
                    </span>
                  </td>
                  <td>
                    <span className={statusBadge(r.status)}>{r.statusRaw}</span>
                  </td>
                  <td>
                    <button className="btn btn-sm" onClick={() => setSelected(r)}>
                      Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="small muted" style={{ marginTop: 10 }}>
        Showing {filtered.length} of {rows.length} entries · {journal.length} from the local
        journal, {chainRows.length} from the live chain scan. {scanNote}
      </p>

      {selected ? (
        <div
          role="dialog"
          aria-label="Operation receipt"
          style={{
            position: "fixed",
            top: 0,
            right: 0,
            bottom: 0,
            width: "min(420px, 92vw)",
            background: "#fff",
            borderLeft: "1px solid var(--border)",
            boxShadow: "-8px 0 24px rgba(0,0,0,0.12)",
            padding: 20,
            overflowY: "auto",
            zIndex: 100,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0 }}>Receipt</h2>
            <button className="btn btn-sm" onClick={() => setSelected(null)}>
              Close
            </button>
          </div>
          <dl className="kv" style={{ marginTop: 16 }}>
            <dt>Operation</dt>
            <dd>{selected.operation}</dd>
            <dt>Type</dt>
            <dd>{selected.type}</dd>
            <dt>Status</dt>
            <dd>
              <span className={statusBadge(selected.status)}>{selected.statusRaw}</span>
            </dd>
            <dt>Time</dt>
            <dd>{selected.time}</dd>
            <dt>Detail</dt>
            <dd>{selected.detail}</dd>
            {selected.token ? (
              <>
                <dt>Token</dt>
                <dd className="mono small">{selected.token}</dd>
              </>
            ) : null}
            {selected.sender ? (
              <>
                <dt>Sender</dt>
                <dd className="mono small">{selected.sender}</dd>
              </>
            ) : null}
            <dt>Source</dt>
            <dd>{selected.source === "journal" ? "Local journal" : "Live chain scan"}</dd>
            <dt>Hash</dt>
            <dd>
              {selected.hash === null ? (
                <span className="muted">No hash recorded</span>
              ) : isRealHash(selected.hash) ? (
                <a
                  className="mono small"
                  href={explorerTx(selected.hash)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {selected.hash}
                </a>
              ) : (
                <span className="mono small muted">{selected.hash}</span>
              )}
            </dd>
          </dl>
          <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
            <button className="btn" disabled={refreshing} onClick={() => void fetchAll()}>
              {refreshing ? "Refreshing…" : "Refresh status"}
            </button>
            <Link className="btn" href="/portfolio?tab=activity">
              Open in Portfolio
            </Link>
          </div>
          <p className="small muted" style={{ marginTop: 12 }}>
            Refresh re-fetches the local journal and the live chain scan.
          </p>
        </div>
      ) : null}
    </div>
  );
}

export default function ActivityPage() {
  return (
    <Suspense fallback={<div className="container page"><p className="muted">Loading activity…</p></div>}>
      <ActivityInner />
    </Suspense>
  );
}
