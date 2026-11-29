"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DEMO_ACTIVITY, DEMO_LOCKS, type DemoLock } from "@/lib/demo-data";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { formatNumber, shortAddress } from "@/lib/amounts";
import { lsGet, lsSet, LS_KEYS } from "@/lib/store";
import { useScenario } from "@/components/ScenarioContext";
import { Metric } from "@/components/ui";

const LOCKS_KEY = LS_KEYS.locks;
const OVERRIDES_KEY = "mylaunchpad.lock-overrides.v1";
const RECEIPTS_KEY = "mylaunchpad.lock-receipts.v1";

interface LockOverride {
  claimed: number;
  claimable: number;
}
interface LocalReceipt {
  lockId: string;
  amount: number;
  token: string;
  time: string;
  note: string;
}

function statusBadge(status: DemoLock["status"]): string {
  if (status === "claimable") return "badge-green";
  if (status === "complete") return "badge-violet";
  if (status === "before-cliff") return "badge-amber";
  return "badge";
}

export default function LockDetailPage({ params }: { params: Promise<{ chainId: string; lock: string }> }) {
  const { chainId, lock: lockId } = use(params);
  const { scenario, address } = useScenario();
  const [draftLocks, setDraftLocks] = useState<DemoLock[]>([]);
  const [overrides, setOverrides] = useState<Record<string, LockOverride>>({});
  const [receipts, setReceipts] = useState<LocalReceipt[]>([]);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [posting, setPosting] = useState(false);
  // "Today" on the timeline is client-only: it is 0 on the server and on the
  // first client render (so SSR and hydration match), then set after mount.
  // Reading Date.now() during render made the marker non-deterministic and
  // broke hydration (UX-04).
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    setNowMs(Date.now());
  }, []);

  useEffect(() => {
    setDraftLocks(lsGet<DemoLock[]>(LOCKS_KEY, []));
    setOverrides(lsGet<Record<string, LockOverride>>(OVERRIDES_KEY, {}));
    setReceipts(lsGet<LocalReceipt[]>(RECEIPTS_KEY, []));
  }, []);

  const chainOk = Number(chainId) === CHAIN_ID;
  const baseLock = useMemo(
    () => [...DEMO_LOCKS, ...draftLocks].find((l) => l.id === lockId),
    [lockId, draftLocks],
  );

  const lock: DemoLock | undefined = useMemo(() => {
    if (!baseLock) return undefined;
    const ov = overrides[baseLock.id];
    if (!ov) return baseLock;
    return {
      ...baseLock,
      claimed: ov.claimed,
      claimable: ov.claimable,
      status: ov.claimable > 0 ? "claimable" : baseLock.status === "complete" ? "complete" : "partial",
      nextRelease: ov.claimable > 0 ? baseLock.nextRelease : baseLock.end,
    };
  }, [baseLock, overrides]);

  const isDraft = baseLock ? baseLock.id.startsWith("demo-lock-") : false;
  const isRecipient = !!address && !!lock && lock.recipient.toLowerCase() === address.toLowerCase();
  const wrongAccount = !!address && !!lock && lock.recipient.toLowerCase() !== address.toLowerCase();

  const claimBlockReason: string | null = useMemo(() => {
    if (!lock) return null;
    if (!address) return "No scenario account selected — select a scenario to check eligibility.";
    if (!isRecipient) return "Wrong recipient — this lock pays a different account.";
    if (lock.status === "complete") return "Completed — the full allocation has already been claimed.";
    if (lock.status === "before-cliff") return `Before cliff — nothing vests until the cliff date (${lock.cliff}).`;
    if (lock.claimable <= 0) return "Zero claimable — nothing is available to claim right now.";
    return null;
  }, [lock, address, isRecipient]);

  const canClaim = claimBlockReason === null && !!lock && lock.claimable > 0;

  // Timeline: start → cliff → end, with the vested portion shaded.
  const timeline = useMemo(() => {
    if (!lock) return { cliffPct: 0, vestedPct: 0, nowPct: 0 };
    const start = new Date(lock.start).getTime();
    const end = new Date(lock.end).getTime();
    const cliff = new Date(lock.cliff).getTime();
    const now = nowMs;
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return { cliffPct: 0, vestedPct: 0, nowPct: 0 };
    return {
      cliffPct: Math.min(100, Math.max(0, ((cliff - start) / (end - start)) * 100)),
      vestedPct: lock.total > 0 ? Math.min(100, (lock.vested / lock.total) * 100) : 0,
      nowPct: now === 0 ? 0 : Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100)),
    };
  }, [lock, nowMs]);

  const confirmClaim = async () => {
    if (!lock || !canClaim) return;
    setPosting(true);
    try {
      await fetch("/api/ops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operation: "demo-lock-claim-review",
          chainId: CHAIN_ID,
          sender: address ?? "no-scenario-address",
          status: "draft",
          detail: `Demo claim reviewed: ${formatNumber(lock.claimable, 0)} ${lock.token} from lock ${lock.id}. No transaction was sent.`,
        }),
      });
    } catch {
      // Journal write is best-effort; the local receipt below still records the demo outcome.
    }
    const nextOverride: LockOverride = { claimed: lock.claimed + lock.claimable, claimable: 0 };
    const nextOverrides = { ...overrides, [lock.id]: nextOverride };
    setOverrides(nextOverrides);
    lsSet(OVERRIDES_KEY, nextOverrides);
    const receipt: LocalReceipt = {
      lockId: lock.id,
      amount: lock.claimable,
      token: lock.token,
      time: new Date().toISOString().slice(0, 16).replace("T", " "),
      note: "DEMO receipt — no transaction was sent.",
    };
    const nextReceipts = [receipt, ...receipts];
    setReceipts(nextReceipts);
    lsSet(RECEIPTS_KEY, nextReceipts);
    setPosting(false);
    setReviewOpen(false);
    setClaimed(true);
  };

  if (!chainOk) {
    return (
      <div className="container page">
        <h1>Lock not found</h1>
        <p className="muted">This lock is not on chain {chainId}. Locks in this profile live on {CHAIN_NAME} ({CHAIN_ID}).</p>
        <Link className="btn" href="/vesting">Back to Vesting</Link>
      </div>
    );
  }

  if (!lock) {
    return (
      <div className="container page">
        <h1>Lock not found</h1>
        <p className="muted">No lock with id <span className="mono">{lockId}</span> exists in this demo profile.</p>
        <Link className="btn" href="/vesting">Back to Vesting</Link>
      </div>
    );
  }

  const remaining = lock.total - lock.claimed;
  const activityReceipts = DEMO_ACTIVITY.filter((a) => a.type === "claim" && a.token === lock.token);
  const localReceipts = receipts.filter((r) => r.lockId === lock.id);

  return (
    <div className="container page">
      <p className="small muted">
        <Link href="/vesting">Vesting</Link> · {CHAIN_NAME} ({CHAIN_ID})
      </p>
      <h1>
        {lock.token} release lock {isDraft ? <span className="badge badge-violet">DEMO draft</span> : null}
      </h1>
      <p className="muted">
        Lock <span className="mono">{lock.id}</span> ·{" "}
        <span className={`badge ${statusBadge(lock.status)}`}>{lock.status}</span>
      </p>

      {wrongAccount ? (
        <div className="notice notice-amber">
          <strong>Viewing as a different account.</strong>
          <div className="small" style={{ marginTop: 4 }}>
            You are viewing as scenario <strong>{scenario}</strong>
            {address ? (
              <> (<span className="mono">{shortAddress(address)}</span>)</>
            ) : null}
            , but this lock pays <span className="mono">{shortAddress(lock.recipient)}</span>. You can inspect the schedule, but you cannot claim from it.
          </div>
        </div>
      ) : null}

      <div className="card">
        <dl className="kv">
          <dt>Token</dt>
          <dd>{lock.token}</dd>
          <dt>Recipient</dt>
          <dd className="mono">{lock.recipient}</dd>
          <dt>Lock profile</dt>
          <dd>Non-revocable — this lock cannot be transferred, revoked or cancelled. No transfer / revoke / cancel controls exist for it.</dd>
          <dt>Schedule</dt>
          <dd>Start {lock.start} · Cliff {lock.cliff} · End {lock.end}</dd>
        </dl>
      </div>

      <h2>Funded schedule timeline</h2>
      <div className="card">
        <div style={{ position: "relative", height: 12, background: "var(--bg-soft)", borderRadius: 999, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${timeline.vestedPct}%`, background: "var(--accent)" }} />
          <div style={{ position: "absolute", left: `${timeline.cliffPct}%`, top: 0, bottom: 0, width: 2, background: "var(--warning)" }} />
          {nowMs > 0 ? (
            <div style={{ position: "absolute", left: `${timeline.nowPct}%`, top: 0, bottom: 0, width: 2, background: "var(--text-strong)" }} />
          ) : null}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 6 }}>
          <span>Start {lock.start}</span>
          <span>Cliff {lock.cliff}</span>
          <span>End {lock.end}</span>
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>
          Violet = vested portion ({timeline.vestedPct.toFixed(1)}%). Amber line = cliff. Dark line = today.
        </p>
      </div>

      <h2>Current totals</h2>
      <div className="grid grid-4">
        <div className="card"><Metric label="Total" value={`${formatNumber(lock.total, 0)} ${lock.token}`} /></div>
        <div className="card"><Metric label="Vested" value={`${formatNumber(lock.vested, 0)} ${lock.token}`} /></div>
        <div className="card"><Metric label="Claimed" value={`${formatNumber(lock.claimed, 0)} ${lock.token}`} /></div>
        <div className="card"><Metric label="Claimable" value={`${formatNumber(lock.claimable, 0)} ${lock.token}`} /></div>
      </div>
      <div className="grid grid-2" style={{ marginTop: 16 }}>
        <div className="card"><Metric label="Remaining (unclaimed)" value={`${formatNumber(remaining, 0)} ${lock.token}`} /></div>
        <div className="card"><Metric label="Next unlock" value={lock.nextRelease} sub={lock.status === "complete" ? "Schedule complete" : "Next release date (DEMO)"} /></div>
      </div>

      <h2>Claim</h2>
      {claimed ? (
        <div className="notice notice-green">
          <strong>DEMO receipt — claim reviewed, no transaction was sent.</strong>
          <div className="small" style={{ marginTop: 4 }}>
            The lock&apos;s claimed / claimable amounts were updated in this browser only. No funds moved and no signature was requested.
          </div>
        </div>
      ) : null}
      {!canClaim && claimBlockReason ? (
        <div className="notice notice-amber">{claimBlockReason}</div>
      ) : null}
      <button className="btn btn-primary" disabled={!canClaim} onClick={() => setReviewOpen(true)}>
        Claim {formatNumber(lock.claimable, 0)} {lock.token}
      </button>
      {!address ? <p className="field-hint">Select a scenario account to check claim eligibility.</p> : null}

      <h2>Receipts</h2>
      {localReceipts.length === 0 && activityReceipts.length === 0 ? (
        <p className="muted small">No receipts recorded for this lock yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Time</th>
                <th>Detail</th>
                <th>Status</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {localReceipts.map((r, i) => (
                <tr key={`local-${i}`}>
                  <td>{r.time}</td>
                  <td>Claimed {formatNumber(r.amount, 0)} {r.token} from this lock</td>
                  <td><span className="badge badge-green">demo reviewed</span></td>
                  <td className="small muted">{r.note}</td>
                </tr>
              ))}
              {activityReceipts.map((a) => (
                <tr key={a.id}>
                  <td>{a.time}</td>
                  <td>{a.detail}</td>
                  <td><span className={`badge ${a.status === "verified" ? "badge-green" : "badge-amber"}`}>{a.status} (DEMO)</span></td>
                  <td><Link href={`/transactions/${CHAIN_ID}/${a.hash}`}>View receipt</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {reviewOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Review claim"
          style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,0.5)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, zIndex: 100 }}
          onClick={() => setReviewOpen(false)}
        >
          <div className="card" style={{ maxWidth: 560, width: "100%", maxHeight: "90vh", overflow: "auto" }} onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>Review claim</h2>
            <dl className="kv">
              <dt>Lock</dt>
              <dd className="mono small">{lock.id}</dd>
              <dt>Token</dt>
              <dd>{lock.token}</dd>
              <dt>Recipient</dt>
              <dd className="mono">{lock.recipient}</dd>
              <dt>Amount</dt>
              <dd>{formatNumber(lock.claimable, 0)} {lock.token}</dd>
              <dt>Costs</dt>
              <dd>No gas — DEMO review only, no transaction is sent.</dd>
              <dt>Chain</dt>
              <dd>{CHAIN_NAME} ({CHAIN_ID})</dd>
            </dl>
            <div className="notice notice-amber">
              Confirming updates this lock&apos;s claimed / claimable amounts in this browser only and records a DEMO receipt. It does not send a transaction or move funds.
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-primary" disabled={posting} onClick={confirmClaim}>
                {posting ? "Recording…" : "Confirm demo claim"}
              </button>
              <button className="btn" onClick={() => setReviewOpen(false)}>Cancel</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
