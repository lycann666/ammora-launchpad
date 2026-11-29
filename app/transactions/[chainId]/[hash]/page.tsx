import Link from "next/link";
import { DEMO_ACTIVITY } from "@/lib/demo-data";
import { CHAIN_ID, CHAIN_NAME, explorerTx } from "@/lib/config";
import { readStore } from "@/lib/server-store";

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

interface ReceiptEvent {
  name: string;
  detail: string;
}

function eventsFor(activity: (typeof DEMO_ACTIVITY)[number]): ReceiptEvent[] {
  if (activity.type === "trade") return [{ name: "Trade executed (demo)", detail: activity.detail }];
  if (activity.type === "claim") return [{ name: "Claim settled (demo)", detail: activity.detail }];
  if (activity.type === "launch") return [{ name: "Launch created (demo)", detail: activity.detail }];
  if (activity.type === "liquidity") return [{ name: "Liquidity updated (demo)", detail: activity.detail }];
  return [{ name: "Activity recorded (demo)", detail: activity.detail }];
}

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
  const isDemoHash = decodedHash.startsWith("0xdemo");
  const isRealLooking = REAL_HASH_RE.test(decodedHash);

  // Re-read the operations journal on every render, so "Check again" sees
  // the latest recorded outcome.
  const journal = readStore<JournalEntry[]>("ops-journal", []);
  const journalEntry = journal.find((e) => e.hash && e.hash.toLowerCase() === decodedHash.toLowerCase());
  const activity = DEMO_ACTIVITY.find((a) => a.hash.toLowerCase() === decodedHash.toLowerCase());

  const known = activity ?? journalEntry;
  const status = activity
    ? activity.status === "verified"
      ? "Verified (DEMO)"
      : activity.status === "pending"
        ? "Pending (DEMO)"
        : `${activity.status} (DEMO)`
    : journalEntry
      ? `${journalEntry.status} (recorded in the ops journal)`
      : null;

  const sender = activity
    ? "Demo preview — no live on-chain sender is recorded for this sample activity."
    : journalEntry
      ? journalEntry.sender
      : "Unknown";

  const events: ReceiptEvent[] = activity
    ? eventsFor(activity)
    : journalEntry
      ? [{ name: "Operation recorded", detail: journalEntry.detail || journalEntry.operation }]
      : [];

  const received = activity ? activity.detail : journalEntry ? journalEntry.detail || journalEntry.operation : null;

  if (!known) {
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
            This hash matches no demo activity and no entry in the operations journal. It may not have been submitted yet, it may still be
            confirming, or it may belong to a different record. Do not assume it succeeded — and do not assume it failed.
          </div>
        </div>
        <div className="card">
          <div className="strong">What to do next</div>
          <ul className="small muted">
            <li>Check again — re-reads the operations journal for a newer recorded outcome.</li>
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
        {isDemoHash ? (
          <span className="badge badge-violet">DEMO receipt — no live explorer hash</span>
        ) : isRealLooking ? (
          <span className="badge badge-green">Receipt</span>
        ) : (
          <span className="badge badge-amber">Unrecognized hash format</span>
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
          <dd>{sender}</dd>
          <dt>Status</dt>
          <dd>{status}</dd>
        </dl>
      </div>

      <h2>Approval / action steps</h2>
      <div className="steps">
        <div className="step done">1 · Reviewed</div>
        <div className="step done">2 · Recorded</div>
        <div className={`step ${status?.startsWith("Verified") ? "done" : "current"}`}>3 · {status?.startsWith("Verified") ? "Verified" : "Awaiting verification"}</div>
      </div>
      <p className="small muted">
        Demo receipts record a review, not an on-chain submission — there is no wallet approval step for a demo entry.
      </p>

      <h2>Canonical receipt</h2>
      <div className="card">
        <dl className="kv">
          <dt>Status</dt>
          <dd>{status}</dd>
          <dt>Confirmations</dt>
          <dd>Not tracked for demo receipts — confirmations apply to live chain submissions only.</dd>
          <dt>Block</dt>
          <dd>Not recorded (demo receipt).</dd>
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
                  <td>{e.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>Actual received quantities</h2>
      <p>{received ?? "No received quantities are recorded for this receipt."}</p>
      <p className="small muted">Quantities above come from the recorded demo activity, not a live chain read.</p>

      {isRealLooking ? (
        <p>
          <a href={explorerTx(decodedHash)} target="_blank" rel="noreferrer">
            View on {CHAIN_NAME} explorer
          </a>
        </p>
      ) : (
        <div className="notice notice-blue">
          DEMO receipt — no live explorer hash. This hash is a demo sample identifier (starting 0xdemo), so there is no explorer link.
        </div>
      )}

      <p style={{ marginTop: 16 }}>
        <Link href="/activity">Return to Activity</Link>
      </p>
    </div>
  );
}
