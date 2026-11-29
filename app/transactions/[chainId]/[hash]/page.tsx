import Link from "next/link";
import { CHAIN_ID, CHAIN_NAME, explorerTx } from "@/lib/config";
import { readStore } from "@/lib/server-store";
import { getPublicClient } from "@/lib/sdk-adapters";

export const dynamic = "force-dynamic";

interface JournalEntry {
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

const REAL_HASH_RE = /^0x[0-9a-fA-F]{64}$/;

export default async function TransactionReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ chainId: string; hash: string }>;
  searchParams: Promise<{ recheck?: string }>;
}) {
  const { chainId, hash } = await params;
  await searchParams; // present so a recheck link re-renders this page fresh
  const decodedHash = decodeURIComponent(hash);
  const chainOk = Number(chainId) === CHAIN_ID;
  const isRealLooking = REAL_HASH_RE.test(decodedHash);

  // Live receipt read from GIWA Sepolia — the canonical source of truth.
  let receipt: Awaited<ReturnType<ReturnType<typeof getPublicClient>["getTransactionReceipt"]>> | null = null;
  let tx: Awaited<ReturnType<ReturnType<typeof getPublicClient>["getTransaction"]>> | null = null;
  let rpcError: string | null = null;
  if (isRealLooking && chainOk) {
    try {
      const client = getPublicClient();
      receipt = await client.getTransactionReceipt({ hash: decodedHash as `0x${string}` });
      tx = await client.getTransaction({ hash: decodedHash as `0x${string}` });
    } catch (e) {
      rpcError = e instanceof Error ? e.message : "RPC read failed.";
      // A missing receipt usually means the transaction is still pending or
      // was never submitted — reported below, never invented.
    }
  }

  // Re-read the operations journal on every render, so "Check again" sees
  // the latest recorded outcome.
  const journal = readStore<JournalEntry[]>("ops-journal", []);
  const journalEntry = journal.find((e) => e.hash && e.hash.toLowerCase() === decodedHash.toLowerCase());

  const status = receipt
    ? receipt.status === "success"
      ? "Confirmed"
      : "Failed (reverted on-chain)"
    : tx
      ? "Pending — submitted, not yet confirmed"
      : journalEntry
        ? `${journalEntry.status} (recorded in the ops journal)`
        : null;

  const sender = tx ? tx.from : journalEntry ? journalEntry.sender : "Unknown";
  const events = receipt
    ? receipt.logs.map((log, i) => ({
        name: `Log ${i + 1}`,
        detail: `Topics: ${log.topics.join(", ")} — data: ${log.data.slice(0, 66)}${log.data.length > 66 ? "…" : ""}`,
      }))
    : journalEntry
      ? [{ name: "Operation recorded", detail: journalEntry.detail || journalEntry.operation }]
      : [];

  if (!receipt && !tx && !journalEntry) {
    return (
      <div className="container page">
        <p className="small muted">
          <Link href="/activity">Activity</Link> · {CHAIN_NAME} ({CHAIN_ID})
        </p>
        <h1>Unknown transaction</h1>
        <p className="muted">
          Hash <span className="mono">{decodedHash}</span>
          {chainOk ? "" : ` on chain ${chainId} (this profile uses ${CHAIN_NAME}, ${CHAIN_ID})`}
        </p>
        <div className="notice notice-amber">
          <strong>The outcome of this transaction is unknown until it is reconciled.</strong>
          <div className="small" style={{ marginTop: 4 }}>
            This hash matches no live receipt and no entry in the operations journal. It may not have been submitted yet, it may still be
            confirming, or it may belong to a different record. Do not assume it succeeded — and do not assume it failed.
            {rpcError ? ` RPC read said: ${rpcError}` : ""}
          </div>
        </div>
        <div className="card">
          <div className="strong">What to do next</div>
          <ul className="small muted">
            <li>Check again — re-reads the live receipt and the operations journal for a newer recorded outcome.</li>
            <li>Return to Activity and look for the matching operation there.</li>
            <li>Never resend a transaction whose outcome is unknown: a duplicate send can move funds twice.</li>
          </ul>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link
              className="btn btn-primary"
              href={`/transactions/${chainId}/${encodeURIComponent(decodedHash)}?recheck=${Date.now()}`}
            >
              Check again
            </Link>
            <Link className="btn" href="/activity">Return to Activity</Link>
          </div>
          <p className="small muted" style={{ marginTop: 12, marginBottom: 0 }}>
            This page never offers to resend an unknown transaction.
          </p>
        </div>
        <p style={{ marginTop: 16 }}>
          <Link href="/activity">Return to origin — Activity</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="container page">
      <p className="small muted">
        <Link href="/activity">Activity</Link> · {CHAIN_NAME} ({CHAIN_ID})
      </p>
      <h1>Transaction receipt</h1>
      <p className="muted">
        {receipt ? (
          <span className={`badge ${receipt.status === "success" ? "badge-green" : "badge-red"}`}>
            {receipt.status === "success" ? "Confirmed on-chain" : "Reverted on-chain"}
          </span>
        ) : tx ? (
          <span className="badge badge-amber">Pending</span>
        ) : (
          <span className="badge">Journal record only</span>
        )}
      </p>

      <div className="card">
        <dl className="kv">
          <dt>Hash</dt>
          <dd className="mono small">{decodedHash}</dd>
          <dt>Network</dt>
          <dd>
            {CHAIN_NAME} ({CHAIN_ID})
            {!chainOk ? ` — note: this URL asked for chain ${chainId}, which is not this profile's chain.` : ""}
          </dd>
          <dt>Sender</dt>
          <dd className="mono">{sender}</dd>
          <dt>Status</dt>
          <dd>{status}</dd>
        </dl>
      </div>

      <h2>Canonical receipt</h2>
      <div className="card">
        <dl className="kv">
          <dt>Status</dt>
          <dd>{status}</dd>
          <dt>Block</dt>
          <dd>{receipt ? String(receipt.blockNumber) : tx ? "Not yet included in a block" : "Not recorded"}</dd>
          <dt>Confirmations</dt>
          <dd>{receipt ? "Included — see the explorer for the current confirmation count" : "Not confirmed yet"}</dd>
          <dt>Gas used</dt>
          <dd>{receipt ? String(receipt.gasUsed) : "—"}</dd>
          <dt>To</dt>
          <dd className="mono small">{tx ? tx.to ?? "—" : "—"}</dd>
          <dt>Value</dt>
          <dd>{tx ? `${tx.value.toString()} wei` : "—"}</dd>
          <dt>Hash</dt>
          <dd className="mono small">{decodedHash}</dd>
        </dl>
      </div>

      <h2>Parsed events</h2>
      {events.length === 0 ? (
        <p className="muted small">No events were parsed for this receipt.</p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Event</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e, i) => (
                <tr key={i}>
                  <td>{e.name}</td>
                  <td className="mono small">{e.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {journalEntry ? (
        <>
          <h2>Operations journal</h2>
          <p className="small muted">{journalEntry.detail || journalEntry.operation}</p>
        </>
      ) : null}

      {isRealLooking ? (
        <p>
          <a href={explorerTx(decodedHash)} target="_blank" rel="noreferrer">
            View on {CHAIN_NAME} explorer
          </a>
        </p>
      ) : null}

      <p style={{ marginTop: 16 }}>
        <Link href="/activity">Return to Activity</Link>
      </p>
    </div>
  );
}
