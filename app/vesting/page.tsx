"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { DEMO_LOCKS, DEMO_TOKENS, SCENARIOS, type DemoLock } from "@/lib/demo-data";
import { CHAIN_ID, CHAIN_NAME } from "@/lib/config";
import { formatNumber, parseUnits, shortAddress } from "@/lib/amounts";
import { lsGet, lsSet, LS_KEYS } from "@/lib/store";
import { useScenario } from "@/components/ScenarioContext";

const LOCKS_KEY = LS_KEYS.locks;
const DEMO_FUNDING_BALANCE = 1_000_000;
const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;

type LockStatus = DemoLock["status"];
type ScheduleType = "linear" | "monthly" | "quarterly" | "custom";

function statusBadge(status: LockStatus): string {
  if (status === "claimable") return "badge-green";
  if (status === "complete") return "badge-violet";
  if (status === "before-cliff") return "badge-amber";
  return "badge";
}

function LockRow({ lock }: { lock: DemoLock }) {
  const remaining = lock.total - lock.claimed;
  return (
    <tr>
      <td>
        <Link href={`/vesting/${CHAIN_ID}/${lock.id}`}>{lock.token}</Link>
        <div className="small muted mono">{shortAddress(lock.id)}</div>
      </td>
      <td className="mono small">{shortAddress(lock.recipient)}</td>
      <td className="num">{formatNumber(lock.total, 0)}</td>
      <td className="num">{formatNumber(lock.vested, 0)}</td>
      <td className="num">{formatNumber(lock.claimed, 0)}</td>
      <td className="num">{formatNumber(lock.claimable, 0)}</td>
      <td className="num">{formatNumber(remaining, 0)}</td>
      <td>{lock.nextRelease}</td>
      <td>
        <span className={`badge ${statusBadge(lock.status)}`}>{lock.status}</span>
      </td>
      <td>
        <Link className="btn btn-sm" href={`/vesting/${CHAIN_ID}/${lock.id}`}>Lock detail</Link>
      </td>
    </tr>
  );
}

export default function VestingPage() {
  const { scenario, address } = useScenario();
  const [draftLocks, setDraftLocks] = useState<DemoLock[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | LockStatus>("all");
  const [tokenFilter, setTokenFilter] = useState("all");
  const [recipientFilter, setRecipientFilter] = useState("");
  const [wizardOpen, setWizardOpen] = useState(false);

  // Wizard state
  const [wizToken, setWizToken] = useState(DEMO_TOKENS[0].address);
  const [wizRecipient, setWizRecipient] = useState<string>(SCENARIOS.recipient.address ?? "");
  const [wizAmount, setWizAmount] = useState("");
  const [wizStart, setWizStart] = useState("2026-12-01");
  const [wizCliff, setWizCliff] = useState("2027-03-01");
  const [wizEnd, setWizEnd] = useState("2027-12-01");
  const [wizSchedule, setWizSchedule] = useState<ScheduleType>("monthly");
  const [wizStep, setWizStep] = useState<0 | 1 | 2>(0);
  const [wizError, setWizError] = useState<string | null>(null);
  const [wizSaved, setWizSaved] = useState<DemoLock | null>(null);

  useEffect(() => {
    setDraftLocks(lsGet<DemoLock[]>(LOCKS_KEY, []));
  }, []);

  const allLocks = useMemo(() => [...DEMO_LOCKS, ...draftLocks], [draftLocks]);
  const selectedToken = DEMO_TOKENS.find((t) => t.address === wizToken) ?? DEMO_TOKENS[0];

  // "My receivable allocations": locks payable to the current scenario account.
  // When the scenario is the recipient persona, that is all recipient locks.
  const receivable = useMemo(() => {
    if (!address) return [];
    return allLocks.filter((l) => l.recipient.toLowerCase() === address.toLowerCase());
  }, [allLocks, address]);

  // "Locks I created": locks on tokens created by the creator persona.
  const createdByCreator = useMemo(() => {
    const creatorTokens = new Set(
      DEMO_TOKENS.filter((t) => t.creator.toLowerCase() === SCENARIOS.creator.address!.toLowerCase()).map((t) => t.address.toLowerCase()),
    );
    return allLocks.filter((l) => creatorTokens.has(l.tokenAddress.toLowerCase()));
  }, [allLocks]);

  const applyFilters = (list: DemoLock[]) =>
    list.filter(
      (l) =>
        (statusFilter === "all" || l.status === statusFilter) &&
        (tokenFilter === "all" || l.token === tokenFilter) &&
        (recipientFilter.trim() === "" || l.recipient.toLowerCase().includes(recipientFilter.trim().toLowerCase())),
    );

  const filteredReceivable = applyFilters(receivable);
  const filteredCreated = applyFilters(createdByCreator);
  const tokenOptions = useMemo(() => Array.from(new Set(allLocks.map((l) => l.token))), [allLocks]);

  // ---- Wizard validation ----
  const amountNum = Number(wizAmount);
  const amountRaw = useMemo(() => {
    if (!wizAmount.trim() || Number.isNaN(amountNum) || amountNum <= 0) return null;
    try {
      return parseUnits(wizAmount.trim(), selectedToken.decimals);
    } catch {
      return null;
    }
  }, [wizAmount, amountNum, selectedToken.decimals]);

  const validate = (): string | null => {
    if (!ADDRESS_RE.test(wizRecipient.trim())) return "Recipient must be a valid address: 0x followed by 40 hex characters.";
    if (!wizAmount.trim() || Number.isNaN(amountNum) || amountNum <= 0 || amountRaw === null) {
      return "Amount must be a positive number (raw-safe decimal string, no floats at the boundary).";
    }
    if (amountNum > DEMO_FUNDING_BALANCE) {
      return `Amount exceeds the stated demo funding balance of ${formatNumber(DEMO_FUNDING_BALANCE, 0)} ${selectedToken.symbol}.`;
    }
    if (!wizStart || !wizCliff || !wizEnd) return "Start, cliff and end dates are all required.";
    if (wizCliff < wizStart) return "Cliff date must be on or after the start date.";
    if (wizEnd <= wizCliff) return "End date must be after the cliff date.";
    if (wizSchedule === "custom") {
      return "Custom / back-loaded schedules are not supported in this demo profile. Choose linear, monthly or quarterly.";
    }
    return null;
  };

  const timelinePct = (date: string): number => {
    const start = new Date(wizStart).getTime();
    const end = new Date(wizEnd).getTime();
    const d = new Date(date).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
    return Math.min(100, Math.max(0, ((d - start) / (end - start)) * 100));
  };

  const createLock = () => {
    const err = validate();
    if (err) {
      setWizError(err);
      return;
    }
    const draft: DemoLock = {
      id: `demo-lock-${Date.now()}`,
      token: selectedToken.symbol,
      tokenAddress: selectedToken.address,
      recipient: wizRecipient.trim(),
      total: amountNum,
      vested: 0,
      claimed: 0,
      claimable: 0,
      nextRelease: wizCliff,
      status: "before-cliff",
      start: wizStart,
      cliff: wizCliff,
      end: wizEnd,
    };
    const next = [...draftLocks, draft];
    setDraftLocks(next);
    lsSet(LOCKS_KEY, next);
    setWizSaved(draft);
    setWizStep(2);
  };

  const resetWizard = () => {
    setWizardOpen(false);
    setWizStep(0);
    setWizError(null);
    setWizSaved(null);
    setWizAmount("");
    setWizSchedule("monthly");
  };

  return (
    <div className="container page">
      <h1>Vesting</h1>
      <p className="muted">
        Token release schedules on {CHAIN_NAME} (chain {CHAIN_ID}). All schedules below are{" "}
        <strong>DEMO sample data</strong> — not live chain data. Lock profiles in this profile are non-revocable.
      </p>
      <div className="notice notice-blue">
        Viewing as scenario <strong>{scenario}</strong>
        {address ? (
          <>
            {" "}· <span className="mono">{shortAddress(address)}</span>
          </>
        ) : (
          <> · no scenario account selected — receivable allocations need an account.</>
        )}
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "16px 0", alignItems: "end" }}>
        <label>
          <span className="small muted">Status</span>
          <select className="select" style={{ width: "auto" }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | LockStatus)}>
            <option value="all">All statuses</option>
            <option value="before-cliff">Before cliff</option>
            <option value="claimable">Claimable</option>
            <option value="partial">Partial</option>
            <option value="complete">Complete</option>
          </select>
        </label>
        <label>
          <span className="small muted">Token</span>
          <select className="select" style={{ width: "auto" }} value={tokenFilter} onChange={(e) => setTokenFilter(e.target.value)}>
            <option value="all">All tokens</option>
            {tokenOptions.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="small muted">Recipient</span>
          <input className="input" style={{ width: 220 }} placeholder="0x…" value={recipientFilter} onChange={(e) => setRecipientFilter(e.target.value)} />
        </label>
        <button className="btn btn-primary" onClick={() => { setWizardOpen(true); setWizStep(0); setWizError(null); setWizSaved(null); }}>
          Create a release
        </button>
      </div>

      <h2>My receivable allocations</h2>
      {!address ? (
        <div className="notice notice-amber">Select a scenario account (for example the recipient persona) to see allocations payable to that account.</div>
      ) : filteredReceivable.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 32 }}>
          <div className="strong">No receivable allocations</div>
          <p className="muted small">No locks pay this account under the current filters.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Token</th><th>Recipient</th><th className="num">Total</th><th className="num">Vested</th>
                <th className="num">Claimed</th><th className="num">Claimable</th><th className="num">Remaining</th>
                <th>Next release</th><th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {filteredReceivable.map((l) => <LockRow key={l.id} lock={l} />)}
            </tbody>
          </table>
        </div>
      )}

      <h2>Locks I created</h2>
      <p className="small muted">Locks on tokens created by the creator persona (Mira Chen, demo).</p>
      {filteredCreated.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 32 }}>
          <div className="strong">No locks created</div>
          <p className="muted small">No locks exist on creator-persona tokens under the current filters.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Token</th><th>Recipient</th><th className="num">Total</th><th className="num">Vested</th>
                <th className="num">Claimed</th><th className="num">Claimable</th><th className="num">Remaining</th>
                <th>Next release</th><th>Status</th><th></th>
              </tr>
            </thead>
            <tbody>
              {filteredCreated.map((l) => <LockRow key={l.id} lock={l} />)}
            </tbody>
          </table>
        </div>
      )}
      {draftLocks.length > 0 ? (
        <p className="small muted" style={{ marginTop: 8 }}>
          {draftLocks.length} draft lock{draftLocks.length === 1 ? "" : "s"} created in this browser are labeled DEMO and stored in localStorage only.
        </p>
      ) : null}

      {wizardOpen ? (
        <div className="card" style={{ marginTop: 24 }}>
          <h2 style={{ marginTop: 0 }}>Create a release</h2>
          <div className="steps">
            <div className={`step ${wizStep > 0 ? "done" : wizStep === 0 ? "current" : ""}`}>1 · Details</div>
            <div className={`step ${wizStep > 1 ? "done" : wizStep === 1 ? "current" : ""}`}>2 · Review &amp; approve</div>
            <div className={`step ${wizStep === 2 ? "done" : ""}`}>3 · Created (DEMO)</div>
          </div>

          {wizStep === 2 && wizSaved ? (
            <>
              <div className="notice notice-green">
                <strong>Draft lock saved (DEMO).</strong>
                <div className="small" style={{ marginTop: 4 }}>
                  {formatNumber(wizSaved.total, 0)} {wizSaved.token} for{" "}
                  <span className="mono">{shortAddress(wizSaved.recipient)}</span>, {wizSaved.start} → {wizSaved.end}.
                  Stored in this browser only — no transaction was sent and nothing was deployed.
                </div>
              </div>
              <Link className="btn btn-primary" href={`/vesting/${CHAIN_ID}/${wizSaved.id}`}>View draft lock</Link>{" "}
              <button className="btn" onClick={resetWizard}>Close</button>
            </>
          ) : wizStep === 1 ? (
            <>
              <dl className="kv">
                <dt>Token</dt>
                <dd>{selectedToken.name} ({selectedToken.symbol})</dd>
                <dt>Recipient</dt>
                <dd className="mono">{wizRecipient.trim()}</dd>
                <dt>Amount</dt>
                <dd>
                  {formatNumber(amountNum, 0)} {selectedToken.symbol}
                  <div className="small muted">raw-safe: {amountRaw !== null ? amountRaw.toString() : "—"} base units ({selectedToken.decimals} decimals)</div>
                </dd>
                <dt>Schedule</dt>
                <dd>{wizSchedule} · start {wizStart} · cliff {wizCliff} · end {wizEnd}</dd>
                <dt>Remainder</dt>
                <dd>{formatNumber(DEMO_FUNDING_BALANCE - amountNum, 0)} {selectedToken.symbol} left of the {formatNumber(DEMO_FUNDING_BALANCE, 0)} {selectedToken.symbol} demo funding balance</dd>
                <dt>Costs</dt>
                <dd>No gas — DEMO draft only, no transaction is sent.</dd>
              </dl>
              <div className="notice notice-amber">
                Step 1 of 2: approving this review does not create anything yet. The next step creates the DEMO draft lock in this browser only.
              </div>
              {wizError ? <p className="field-error">{wizError}</p> : null}
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn btn-primary" onClick={createLock}>Approve &amp; create draft lock</button>
                <button className="btn" onClick={() => setWizStep(0)}>Back to details</button>
                <button className="btn" onClick={resetWizard}>Cancel</button>
              </div>
            </>
          ) : (
            <>
              <label className="field" htmlFor="wiz-token">Token</label>
              <select id="wiz-token" className="select" value={wizToken} onChange={(e) => setWizToken(e.target.value)}>
                {DEMO_TOKENS.map((t) => (
                  <option key={t.address} value={t.address}>{t.name} ({t.symbol})</option>
                ))}
              </select>

              <label className="field" htmlFor="wiz-recipient">Recipient address</label>
              <input
                id="wiz-recipient"
                className="input mono"
                value={wizRecipient}
                onChange={(e) => setWizRecipient(e.target.value)}
                placeholder="0x…"
              />
              <div className="field-hint">Must be 0x followed by 40 hex characters.</div>
              {wizRecipient && !ADDRESS_RE.test(wizRecipient.trim()) ? (
                <div className="field-error">That address is not valid.</div>
              ) : null}

              <label className="field" htmlFor="wiz-amount">Amount ({selectedToken.symbol})</label>
              <input
                id="wiz-amount"
                className="input"
                inputMode="decimal"
                value={wizAmount}
                onChange={(e) => setWizAmount(e.target.value)}
                placeholder="e.g. 25000"
              />
              <div className="field-hint">
                Demo funding balance: {formatNumber(DEMO_FUNDING_BALANCE, 0)} {selectedToken.symbol}. Amount must be positive and no larger than this balance.
                {amountNum > 0 && !Number.isNaN(amountNum) ? (
                  <> Remainder after this release: {formatNumber(DEMO_FUNDING_BALANCE - amountNum, 0)} {selectedToken.symbol}.</>
                ) : null}
              </div>

              <div className="grid grid-3">
                <div>
                  <label className="field" htmlFor="wiz-start">Start date</label>
                  <input id="wiz-start" type="date" className="input" value={wizStart} onChange={(e) => setWizStart(e.target.value)} />
                </div>
                <div>
                  <label className="field" htmlFor="wiz-cliff">Cliff date</label>
                  <input id="wiz-cliff" type="date" className="input" value={wizCliff} onChange={(e) => setWizCliff(e.target.value)} />
                </div>
                <div>
                  <label className="field" htmlFor="wiz-end">End date</label>
                  <input id="wiz-end" type="date" className="input" value={wizEnd} onChange={(e) => setWizEnd(e.target.value)} />
                </div>
              </div>
              <div className="field-hint">Cliff must be on or after the start date; end must be after the cliff date.</div>

              <label className="field" htmlFor="wiz-schedule">Schedule / cadence</label>
              <select id="wiz-schedule" className="select" value={wizSchedule} onChange={(e) => setWizSchedule(e.target.value as ScheduleType)}>
                <option value="linear">Linear vesting</option>
                <option value="monthly">Monthly releases</option>
                <option value="quarterly">Quarterly releases</option>
                <option value="custom">Custom / back-loaded</option>
              </select>
              {wizSchedule === "custom" ? (
                <div className="field-error">Custom / back-loaded schedules are not supported in this demo profile.</div>
              ) : null}

              <h3>Timeline summary</h3>
              <div style={{ position: "relative", height: 10, background: "var(--bg-soft)", borderRadius: 999, margin: "8px 0 4px" }}>
                <div style={{ position: "absolute", left: `${timelinePct(wizStart)}%`, width: 2, height: 10, background: "var(--accent)" }} />
                <div style={{ position: "absolute", left: `${timelinePct(wizCliff)}%`, width: 2, height: 10, background: "var(--warning)" }} />
                <div style={{ position: "absolute", left: `${timelinePct(wizEnd)}%`, width: 2, height: 10, background: "var(--success)" }} />
              </div>
              <p className="small muted">
                Start {wizStart || "—"} · Cliff {wizCliff || "—"} · End {wizEnd || "—"} · Total{" "}
                {amountNum > 0 && !Number.isNaN(amountNum) ? `${formatNumber(amountNum, 0)} ${selectedToken.symbol}` : "—"} · Nothing vests before the cliff.
              </p>

              {wizError ? <p className="field-error">{wizError}</p> : null}
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    const err = validate();
                    if (err) setWizError(err);
                    else {
                      setWizError(null);
                      setWizStep(1);
                    }
                  }}
                >
                  Review release
                </button>
                <button className="btn" onClick={resetWizard}>Cancel</button>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
