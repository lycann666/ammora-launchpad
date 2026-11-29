"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { lsGet, lsSet, LS_KEYS } from "@/lib/store";
import { useWallet } from "@/lib/wallet";
import { BLOCKED_CONFIG, CHAIN_NAME, STANDARD_TARGET_RAW } from "@/lib/config";
import { formatNumber, shortAddress } from "@/lib/amounts";

const TOTAL_SUPPLY = 1_000_000_000;
const STEPS = ["Details", "Policy", "Allocations", "First buy", "Review"] as const;

interface AllocationRow {
  label: string;
  amount: string;
  cliffMonths: string;
  durationMonths: string;
}

interface Draft {
  name: string;
  symbol: string;
  description: string;
  website: string;
  x: string;
  telegram: string;
  artworkUrl: string | null;
  artworkId: string | null;
  artworkName: string | null;
  allocations: AllocationRow[];
  firstBuyWeth: string;
  skipFirstBuy: boolean;
}

const DEFAULT_ALLOCATIONS: AllocationRow[] = [
  { label: "Team", amount: "100000000", cliffMonths: "6", durationMonths: "24" },
  { label: "Community", amount: "700000000", cliffMonths: "0", durationMonths: "12" },
  { label: "Liquidity / migration reserve", amount: "150000000", cliffMonths: "0", durationMonths: "0" },
  { label: "Locked", amount: "50000000", cliffMonths: "12", durationMonths: "12" },
];

function defaultDraft(): Draft {
  return {
    name: "",
    symbol: "",
    description: "",
    website: "",
    x: "",
    telegram: "",
    artworkUrl: null,
    artworkId: null,
    artworkName: null,
    allocations: DEFAULT_ALLOCATIONS.map((a) => ({ ...a })),
    firstBuyWeth: "",
    skipFirstBuy: true,
  };
}

function isValidHttpUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const u = new URL(value.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

type PolicyCheck = { ok: true } | { ok: false; reason: string; code: string };

interface PolicyResponse {
  defaultProfile: {
    id: string;
    label: string;
    quoteSymbol: string;
    quoteDecimals: number;
    targetHuman: string;
    migrationQuoteThresholdRaw: string;
    metric: string;
    registeredConfigId: number | null;
    registeredConfigHash: string | null;
    status: string;
  };
  proposal: {
    totalSupplyRaw: string;
    saleAllocationRaw: string;
    migrationBaseRequiredRaw: string;
    lockedBaseTotalRaw: string;
    quoteCapacityRaw: string;
    migrationQuoteRequiredRaw: string;
    migrationFeeRaw: string;
    totalSupplyHuman: string;
    decimals: number;
  };
  reconciliation: PolicyCheck;
  blockedConfig: typeof BLOCKED_CONFIG & { reason: string };
  note: string;
}

type UploadResponse =
  | { ok: true; url: string; id: string; mime: string; size: number; sha256: string }
  | { ok: false; error: string };

export default function CreatePage() {
  const router = useRouter();
  const { state: walletState, sendTransaction } = useWallet();
  const [draft, setDraft] = useState<Draft>(defaultDraft);
  const [revalidation, setRevalidation] = useState<{ ok: boolean; reason?: string } | null>(null);
  const [revalidating, setRevalidating] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [policy, setPolicy] = useState<PolicyResponse | null>(null);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Resume saved draft.
  useEffect(() => {
    const saved = lsGet<Draft | null>(LS_KEYS.draft, null);
    if (saved) {
      setDraft({ ...defaultDraft(), ...saved, allocations: saved.allocations?.length ? saved.allocations : defaultDraft().allocations });
    }
    setLoaded(true);
  }, []);

  // Autosave on every change.
  useEffect(() => {
    if (!loaded) return;
    lsSet(LS_KEYS.draft, draft);
    setSavedAt(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
  }, [draft, loaded]);

  // Fetch the launch policy.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/launch/policy")
      .then((r) => {
        if (!r.ok) throw new Error(`Policy request failed (${r.status})`);
        return r.json() as Promise<PolicyResponse>;
      })
      .then((data) => { if (!cancelled) setPolicy(data); })
      .catch((e) => { if (!cancelled) setPolicyError(e instanceof Error ? e.message : "Could not load the launch policy."); });
    return () => { cancelled = true; };
  }, []);

  const update = useCallback(<K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }));
  }, []);

  const updateAllocation = useCallback((index: number, patch: Partial<AllocationRow>) => {
    setDraft((d) => ({
      ...d,
      allocations: d.allocations.map((a, i) => (i === index ? { ...a, ...patch } : a)),
    }));
  }, []);

  const allocationSum = draft.allocations.reduce((s, a) => s + (Number(a.amount) || 0), 0);
  const allocationRemainder = TOTAL_SUPPLY - allocationSum;
  const allocationOk = allocationRemainder === 0;

  const validateStep = (s: number): string[] => {
    const errs: string[] = [];
    if (s === 0) {
      if (!draft.name.trim()) errs.push("Token name is required.");
      if (draft.name.length > 32) errs.push("Token name must be 32 characters or fewer.");
      if (!draft.symbol.trim()) errs.push("Symbol is required.");
      if (draft.symbol.length > 8) errs.push("Symbol must be 8 characters or fewer.");
      if (!/^[A-Z0-9]+$/.test(draft.symbol.trim())) errs.push("Symbol must be uppercase letters and numbers only.");
      if (draft.description.length > 500) errs.push("Description must be 500 characters or fewer.");
      if (!isValidHttpUrl(draft.website)) errs.push("Website must be a valid http(s) URL.");
      if (!isValidHttpUrl(draft.x)) errs.push("X link must be a valid http(s) URL.");
      if (!isValidHttpUrl(draft.telegram)) errs.push("Telegram link must be a valid http(s) URL.");
    }
    if (s === 2) {
      if (!allocationOk) errs.push(`Allocations must sum to exactly ${formatNumber(TOTAL_SUPPLY, 0)} tokens (currently ${formatNumber(allocationSum, 0)}).`);
      draft.allocations.forEach((a) => {
        if (Number(a.amount) < 0 || !Number.isFinite(Number(a.amount))) errs.push(`Allocation "${a.label}" must be a non-negative number.`);
        if (Number(a.cliffMonths) < 0 || Number(a.durationMonths) < 0) errs.push(`Release schedule for "${a.label}" cannot be negative.`);
      });
    }
    if (s === 3 && !draft.skipFirstBuy && draft.firstBuyWeth.trim()) {
      const n = Number(draft.firstBuyWeth);
      if (!Number.isFinite(n) || n <= 0) errs.push("First buy amount must be a positive number of WETH.");
    }
    return errs;
  };

  const goNext = () => {
    const errs = validateStep(step);
    setErrors(errs);
    if (errs.length > 0) return;
    const next = Math.min(step + 1, STEPS.length - 1);
    setStep(next);
    setMaxStep((m) => Math.max(m, next));
  };

  const goTo = (s: number) => {
    if (s <= maxStep) {
      setErrors([]);
      setStep(s);
    }
  };

  const uploadFile = async (file: File) => {
    setUploadError(null);
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      setUploadError("Only PNG, JPEG, WebP or GIF images are accepted.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File is too large — maximum is 5 MB.");
      return;
    }
    setUploading(true);
    setUploadProgress("Uploading…");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      const data = (await res.json()) as UploadResponse;
      if (!data.ok) {
        setUploadError(data.error || "Upload failed.");
        setUploadProgress(null);
        return;
      }
      setDraft((d) => ({ ...d, artworkUrl: data.url, artworkId: data.id, artworkName: file.name }));
      setUploadProgress("Uploaded.");
    } catch (e) {
      setUploadError(e instanceof Error ? `Upload failed: ${e.message}` : "Upload failed. Your draft was kept; try again.");
      setUploadProgress(null);
    } finally {
      setUploading(false);
    }
  };

  // Draft revalidation: re-check the registered Config live before any
  // create is attempted (planner + Create + draft paths all enforce this).
  const revalidateDraft = async (): Promise<boolean> => {
    const configId = policy?.defaultProfile.registeredConfigId;
    if (!configId) {
      setRevalidation({ ok: false, reason: "No Standard Config is registered yet. Live Create is unavailable until the operator registers one." });
      return false;
    }
    setRevalidating(true);
    try {
      const res = await fetch("/api/launch/policy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ configId, configHash: policy?.defaultProfile.registeredConfigHash }),
      });
      const json = await res.json();
      if (!json.ok) {
        setRevalidation({ ok: false, reason: json.reason || json.error || "Config revalidation failed." });
        return false;
      }
      setRevalidation({ ok: true });
      return true;
    } catch (e) {
      setRevalidation({ ok: false, reason: e instanceof Error ? e.message : "Config revalidation failed." });
      return false;
    } finally {
      setRevalidating(false);
    }
  };

  const submitLive = async () => {
    const allErrors = [...validateStep(0), ...validateStep(2), ...validateStep(3)];
    setErrors(allErrors);
    if (allErrors.length > 0) return;
    if (walletState.status !== "connected") {
      setErrors(["Connect your wallet first — creating a launch is a real transaction signed by your wallet."]);
      return;
    }
    if (walletState.chainId !== 91342) {
      setErrors([`You are on chain ${walletState.chainId}. Switch to ${CHAIN_NAME} (91342) to create a launch.`]);
      return;
    }
    setSubmitting(true);
    try {
      const ok = await revalidateDraft();
      if (!ok) return;
      const metadataURI = `data:application/json,${encodeURIComponent(JSON.stringify({
        name: draft.name.trim(),
        symbol: draft.symbol.trim(),
        description: draft.description.trim(),
        image: draft.artworkUrl || undefined,
        website: draft.website.trim() || undefined,
        x: draft.x.trim() || undefined,
        telegram: draft.telegram.trim() || undefined,
      }))}`;
      const res = await fetch("/api/launch/build", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name.trim(),
          symbol: draft.symbol.trim(),
          metadataURI,
          tokenDecimals: 9,
        }),
      });
      const json = await res.json();
      if (!json.ok) {
        setErrors([json.error || "Could not build the create transaction."]);
        return;
      }
      const hash = await sendTransaction({
        to: json.tx.to,
        data: json.tx.data,
        value: json.tx.value === "0" ? "0x0" : `0x${BigInt(json.tx.value).toString(16)}`,
      });
      router.push(`/create/result/91342/${hash}`);
    } catch (e) {
      setErrors([e instanceof Error ? e.message : "Creating the launch failed. No token was created."]);
    } finally {
      setSubmitting(false);
    }
  };

  const timelineSummary = draft.allocations
    .map((a) => {
      const cliff = Number(a.cliffMonths) || 0;
      const dur = Number(a.durationMonths) || 0;
      if (cliff === 0 && dur === 0) return `${a.label}: ${formatNumber(Number(a.amount) || 0, 0)} unlocked at launch.`;
      if (cliff === 0) return `${a.label}: ${formatNumber(Number(a.amount) || 0, 0)} vests linearly over ${dur} month${dur === 1 ? "" : "s"} from launch.`;
      if (dur === 0) return `${a.label}: ${formatNumber(Number(a.amount) || 0, 0)} unlocks in full after a ${cliff}-month cliff.`;
      return `${a.label}: ${formatNumber(Number(a.amount) || 0, 0)} locked for ${cliff} months, then vests linearly over ${dur} months.`;
    })
    .join(" ");

  const previewLetter = (draft.symbol || draft.name || "?").slice(0, 1).toUpperCase();

  return (
    <div className="container page">
      <h1>Create a token</h1>
      <p className="muted">Launch a new token on {CHAIN_NAME} (91342). Your draft autosaves in this browser.</p>
      {policy?.defaultProfile.registeredConfigId ? (
        <div className="notice notice-green">
          <strong>Live Create available:</strong> Standard 6.5 WETH Config #{policy.defaultProfile.registeredConfigId} is
          registered. Creating sends a real transaction from your connected wallet on {CHAIN_NAME} — review it in your
          wallet before signing.
        </div>
      ) : (
        <div className="notice notice-amber">
          <strong>Live Create unavailable:</strong> no Config matching the Standard 6.5 WETH profile is registered yet.
          Create stays unavailable until the operator reviews and signs the Standard Config registration.{" "}
          <Link href="/operator">Open Operator → Configs</Link>
        </div>
      )}

      <div className="steps" role="tablist" aria-label="Create steps">
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={step === i}
            aria-current={i === step ? "step" : undefined}
            className={`step ${i < step ? "done" : ""} ${i === step ? "current" : ""}`}
            onClick={() => goTo(i)}
            disabled={i > maxStep}
            style={{ cursor: i <= maxStep ? "pointer" : "default" }}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>
      {savedAt ? <p className="small muted">Draft saved {savedAt} · resumes automatically when you return.</p> : null}

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div style={{ minWidth: 0 }}>
          {errors.length > 0 ? (
            <div className="notice notice-red">
              <strong>Please fix the following:</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                {errors.map((e) => <li key={e}>{e}</li>)}
              </ul>
            </div>
          ) : null}

          {step === 0 ? (
            <div className="card">
              <h2 style={{ marginTop: 0 }}>1. Details</h2>
              <label className="field" htmlFor="tok-name">Token name ({draft.name.length}/32)</label>
              <input
                id="tok-name" className="input" maxLength={32} value={draft.name}
                onChange={(e) => update("name", e.target.value)} placeholder="e.g. My Community Token"
              />
              <label className="field" htmlFor="tok-symbol">Symbol ({draft.symbol.length}/8, uppercase)</label>
              <input
                id="tok-symbol" className="input" maxLength={8} value={draft.symbol}
                onChange={(e) => update("symbol", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                placeholder="e.g. MTK"
              />
              <label className="field" htmlFor="tok-desc">Description ({draft.description.length}/500)</label>
              <textarea
                id="tok-desc" className="textarea" rows={4} maxLength={500} value={draft.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="What is this token for?"
              />
              <p className="field-hint">Keep it factual — the description appears on the token page.</p>

              <label className="field">Artwork (PNG, JPEG, WebP or GIF, max 5 MB)</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void uploadFile(f);
                  e.target.value = "";
                }}
              />
              <div
                className={`dropzone ${dragging ? "dragging" : ""}`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) void uploadFile(f);
                }}
              >
                {draft.artworkUrl ? (
                  <div>
                    <img src={draft.artworkUrl} alt="Token artwork preview" width={96} height={96} className="token-art" />
                    <p className="small" style={{ margin: "8px 0 4px" }}>{draft.artworkName}</p>
                    <p className="small muted">Stored in local preview storage — local URLs cannot become live token metadata.</p>
                  </div>
                ) : (
                  <p>Drag an image here, or <button type="button" className="btn btn-sm" onClick={() => fileInputRef.current?.click()}>choose a file</button></p>
                )}
              </div>
              {uploading ? <p className="small muted">{uploadProgress}</p> : null}
              {uploadError ? (
                <div className="notice notice-red">
                  {uploadError}{" "}
                  <button type="button" className="btn btn-sm" onClick={() => fileInputRef.current?.click()}>Retry upload</button>
                </div>
              ) : null}
              {draft.artworkUrl ? (
                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button type="button" className="btn btn-sm" onClick={() => fileInputRef.current?.click()}>Replace</button>
                  <button type="button" className="btn btn-sm" onClick={() => {
                    setDraft((d) => ({ ...d, artworkUrl: null, artworkId: null, artworkName: null }));
                  }}>Remove</button>
                </div>
              ) : null}

              <label className="field" htmlFor="tok-website">Website (optional)</label>
              <input id="tok-website" className="input" type="url" value={draft.website} onChange={(e) => update("website", e.target.value)} placeholder="https://example.org" />
              <label className="field" htmlFor="tok-x">X (optional)</label>
              <input id="tok-x" className="input" type="url" value={draft.x} onChange={(e) => update("x", e.target.value)} placeholder="https://x.com/yourtoken" />
              <label className="field" htmlFor="tok-telegram">Telegram (optional)</label>
              <input id="tok-telegram" className="input" type="url" value={draft.telegram} onChange={(e) => update("telegram", e.target.value)} placeholder="https://t.me/yourtoken" />
            </div>
          ) : null}

          {step === 1 ? (
            <div className="card">
              <h2 style={{ marginTop: 0 }}>2. Policy</h2>
              {policyError ? (
                <div className="notice notice-red">
                  Could not load the launch policy: {policyError}. The Standard proposal below is shown from the
                  app configuration as a fallback — it is still only a proposal until the operator reviews and signs it.
                </div>
              ) : null}
              {!policy && !policyError ? <p className="muted">Loading launch policy…</p> : null}
              {policy ? (
                <>
                  <div className="notice notice-blue">
                    <div className="strong">{policy.defaultProfile.label} — proposal</div>
                    <p className="small" style={{ margin: "6px 0 0" }}>
                      Migration threshold (raw): <span className="mono">{policy.defaultProfile.migrationQuoteThresholdRaw}</span> ·{" "}
                      {policy.defaultProfile.targetHuman} {policy.defaultProfile.quoteSymbol} · metric:{" "}
                      {policy.defaultProfile.metric}. Status: {policy.defaultProfile.status}. Registered Config:{" "}
                      {policy.defaultProfile.registeredConfigId === null ? "none yet" : String(policy.defaultProfile.registeredConfigId)}.
                    </p>
                  </div>
                  <dl className="kv">
                    <dt>Total supply</dt><dd>{policy.proposal.totalSupplyHuman} tokens · {policy.proposal.decimals} decimals</dd>
                    <dt>Sale allocation</dt><dd>{formatNumber(Number(policy.proposal.saleAllocationRaw) / 1e9, 0)} tokens</dd>
                    <dt>Migration base required</dt><dd>{formatNumber(Number(policy.proposal.migrationBaseRequiredRaw) / 1e9, 0)} tokens</dd>
                    <dt>Locked base total</dt><dd>{formatNumber(Number(policy.proposal.lockedBaseTotalRaw) / 1e9, 0)} tokens</dd>
                    <dt>Quote capacity (gross)</dt><dd>{formatNumber(Number(policy.proposal.quoteCapacityRaw) / 1e18, 1)} WETH</dd>
                    <dt>Migration quote required</dt><dd>{formatNumber(Number(policy.proposal.migrationQuoteRequiredRaw) / 1e18, 1)} WETH</dd>
                    <dt>Migration fee</dt><dd>{formatNumber(Number(policy.proposal.migrationFeeRaw) / 1e18, 2)} WETH</dd>
                  </dl>
                  {policy.reconciliation.ok ? (
                    <div className="notice notice-green">
                      Curve + migration budget reconciles: supply covers the sale allocation, the migration base
                      requirement and locked allocations, and net quote capacity covers the graduation pool.
                    </div>
                  ) : (
                    <div className="notice notice-red">
                      Budget does not reconcile: {policy.reconciliation.reason} ({policy.reconciliation.code})
                    </div>
                  )}
                  <div className="notice notice-red">
                    <div className="strong">Config #6 is blocked for new launches</div>
                    <p className="small" style={{ margin: "6px 0 0" }}>
                      Chain {policy.blockedConfig.chainId} · Registry{" "}
                      <span className="mono">{shortAddress(policy.blockedConfig.registry)}</span> · Config{" "}
                      {policy.blockedConfig.configId}. {policy.blockedConfig.reason}
                    </p>
                  </div>
                  <p className="small muted">{policy.note}</p>
                  <p className="small">
                    The Standard 6.5 WETH proposal is selected by default. It requires operator review and a wallet
                    signature before any live registration — until then it stays a proposal and Create stays unavailable.
                  </p>
                </>
              ) : (
                <dl className="kv">
                  <dt>Standard target</dt><dd>6.5 WETH — migrationQuoteThresholdRaw {STANDARD_TARGET_RAW.toString()} (net quote reserve)</dd>
                  <dt>Supply</dt><dd>1,000,000,000 tokens · 9 decimals</dd>
                </dl>
              )}
            </div>
          ) : null}

          {step === 2 ? (
            <div className="card">
              <h2 style={{ marginTop: 0 }}>3. Allocations</h2>
              <p className="muted small">
                Allocations must sum to the total supply of {formatNumber(TOTAL_SUPPLY, 0)} tokens exactly.
              </p>
              {draft.allocations.map((a, i) => (
                <div key={a.label} style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-end", flexWrap: "wrap" }}>
                    <div style={{ flex: "1 1 160px" }}>
                      <label className="field" htmlFor={`alloc-${i}`}>{a.label} (tokens)</label>
                      <input
                        id={`alloc-${i}`} className="input" type="number" min="0" step="1"
                        value={a.amount} onChange={(e) => updateAllocation(i, { amount: e.target.value })}
                      />
                    </div>
                    <div style={{ flex: "0 1 110px" }}>
                      <label className="field" htmlFor={`cliff-${i}`}>Cliff (months)</label>
                      <input
                        id={`cliff-${i}`} className="input" type="number" min="0" step="1"
                        value={a.cliffMonths} onChange={(e) => updateAllocation(i, { cliffMonths: e.target.value })}
                      />
                    </div>
                    <div style={{ flex: "0 1 130px" }}>
                      <label className="field" htmlFor={`dur-${i}`}>Duration (months)</label>
                      <input
                        id={`dur-${i}`} className="input" type="number" min="0" step="1"
                        value={a.durationMonths} onChange={(e) => updateAllocation(i, { durationMonths: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              ))}
              <div style={{ marginTop: 14 }}>
                <div className="small">
                  Total allocated: <strong>{formatNumber(allocationSum, 0)}</strong> · Remaining:{" "}
                  <strong style={{ color: allocationOk ? "var(--success)" : "var(--danger)" }}>
                    {formatNumber(allocationRemainder, 0)}
                  </strong>
                </div>
                {!allocationOk ? (
                  <div className="field-error">
                    Allocations must sum to exactly {formatNumber(TOTAL_SUPPLY, 0)} tokens. Adjust the amounts above.
                  </div>
                ) : (
                  <div className="small" style={{ color: "var(--success)", marginTop: 4 }}>Allocations reconcile with total supply.</div>
                )}
              </div>
              <h3>Release schedule</h3>
              <p className="small">{timelineSummary}</p>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="card">
              <h2 style={{ marginTop: 0 }}>4. First buy (optional)</h2>
              <p className="muted small">
                Buy some of your own token at launch. This is optional — you can skip it and buy later from the
                token page.
              </p>
              <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 600, fontSize: 14 }}>
                <input
                  type="checkbox" checked={draft.skipFirstBuy}
                  onChange={(e) => update("skipFirstBuy", e.target.checked)}
                />
                Skip the first buy
              </label>
              {!draft.skipFirstBuy ? (
                <>
                  <label className="field" htmlFor="first-buy">First buy amount (WETH)</label>
                  <input
                    id="first-buy" className="input" type="number" min="0" step="any" inputMode="decimal"
                    value={draft.firstBuyWeth} onChange={(e) => update("firstBuyWeth", e.target.value)}
                    placeholder="e.g. 0.1"
                  />
                  <p className="field-hint">
                    The first buy is a separate trade on the token page after the launch is created — it is not part
                    of the create transaction. It pays network gas on top of the WETH amount, plus the curve trading
                    fee shown at review. Your amount here is remembered in the draft.
                  </p>
                </>
              ) : null}
            </div>
          ) : null}

          {step === 4 ? (
            <div className="card">
              <h2 style={{ marginTop: 0 }}>5. Review</h2>
              <p className="muted small">Check everything before submitting. Use Edit to go back — your values are kept.</p>
              <dl className="kv">
                <dt>Artwork</dt>
                <dd>
                  {draft.artworkUrl ? (
                    <img src={draft.artworkUrl} alt="Token artwork" width={64} height={64} className="token-art" />
                  ) : "No artwork uploaded (placeholder will be used)."}
                </dd>
                <dt>Name</dt><dd>{draft.name || "—"} <button type="button" className="btn btn-sm" onClick={() => setStep(0)}>Edit</button></dd>
                <dt>Symbol</dt><dd>{draft.symbol || "—"}</dd>
                <dt>Description</dt><dd>{draft.description || "—"}</dd>
                <dt>Links</dt>
                <dd>
                  {[draft.website, draft.x, draft.telegram].filter(Boolean).join(" · ") || "None provided."}{" "}
                  <button type="button" className="btn btn-sm" onClick={() => setStep(0)}>Edit</button>
                </dd>
                <dt>Policy</dt>
                <dd>
                  Standard target — 6.5 WETH proposal (migrationQuoteThresholdRaw {STANDARD_TARGET_RAW.toString()}).
                  Config #6 is blocked. Requires operator review + signature before live registration.{" "}
                  <button type="button" className="btn btn-sm" onClick={() => setStep(1)}>Edit</button>
                </dd>
                <dt>Supply</dt><dd>{formatNumber(TOTAL_SUPPLY, 0)} tokens · 9 decimals</dd>
                <dt>Allocations</dt>
                <dd>
                  {draft.allocations.map((a) => `${a.label}: ${formatNumber(Number(a.amount) || 0, 0)}`).join(" · ")}
                  {allocationOk ? " — sums to total supply." : " — DOES NOT sum to total supply."}{" "}
                  <button type="button" className="btn btn-sm" onClick={() => setStep(2)}>Edit</button>
                </dd>
                <dt>Release schedule</dt><dd>{timelineSummary}</dd>
                <dt>First buy</dt>
                <dd>
                  {draft.skipFirstBuy ? "Skipped." : `${draft.firstBuyWeth || "0"} WETH (plus gas + curve fee when live).`}{" "}
                  <button type="button" className="btn btn-sm" onClick={() => setStep(3)}>Edit</button>
                </dd>
                <dt>Costs</dt>
                <dd>Creating sends a real transaction from your wallet: network gas plus the pool creation fee (0 in the Standard profile). The exact amounts are shown in your wallet before you sign.</dd>
                <dt>Config revalidation</dt>
                <dd>
                  {revalidation ? (
                    revalidation.ok ? "Revalidated live just now — the registered Config qualifies as Standard." : `Blocked: ${revalidation.reason}`
                  ) : "Not revalidated yet in this session — it runs automatically when you submit."}{" "}
                  <button type="button" className="btn btn-sm" onClick={() => void revalidateDraft()} disabled={revalidating}>
                    {revalidating ? "Revalidating…" : "Revalidate now"}
                  </button>
                </dd>
              </dl>
              {!policy?.defaultProfile.registeredConfigId ? (
                <div className="notice notice-amber">
                  Live Create is unavailable until the Standard Config is registered.{" "}
                  <Link href="/operator">Open Operator → Configs</Link> to review and sign the registration.
                </div>
              ) : (
                <div className="notice">
                  Submitting sends a real transaction from your connected wallet. Your wallet shows the exact
                  transaction before you sign — check the Config, token name and symbol there.
                </div>
              )}
              <button
                className="btn btn-primary"
                type="button"
                onClick={() => void submitLive()}
                disabled={submitting || !policy?.defaultProfile.registeredConfigId}
              >
                {submitting ? "Waiting for wallet…" : "Create on GIWA Sepolia"}
              </button>
            </div>
          ) : null}

          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
            {step > 0 ? <button type="button" className="btn" onClick={() => { setErrors([]); setStep(step - 1); }}>Back</button> : null}
            {step < STEPS.length - 1 ? (
              <button type="button" className="btn btn-primary" onClick={goNext}>Continue</button>
            ) : null}
            <Link className="btn" href="/launches" style={{ marginLeft: "auto" }}>Cancel</Link>
          </div>
        </div>

        <div style={{ minWidth: 0 }}>
          <details className="card" open>
            <summary style={{ fontWeight: 700, cursor: "pointer" }}>Launch summary</summary>
            <div style={{ marginTop: 12, display: "flex", gap: 12, alignItems: "center" }}>
              {draft.artworkUrl ? (
                <img src={draft.artworkUrl} alt="Token artwork preview" width={56} height={56} className="token-art" />
              ) : (
                <div
                  style={{ width: 56, height: 56, borderRadius: 10, background: "#6d28d9", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 800 }}
                >
                  {previewLetter}
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <div className="strong">{draft.name || "Untitled token"}</div>
                <div className="small muted">{draft.symbol || "—"} · {CHAIN_NAME} (91342)</div>
                <span className="badge badge-violet">Standard target — 6.5 WETH</span>
              </div>
            </div>
            <p className="small muted" style={{ marginTop: 10 }}>{draft.description || "No description yet."}</p>
            <dl className="kv" style={{ gridTemplateColumns: "140px 1fr" }}>
              <dt>Supply</dt><dd>{formatNumber(TOTAL_SUPPLY, 0)} · 9 decimals</dd>
              <dt>Allocations</dt><dd>{allocationOk ? "Reconciled" : `Off by ${formatNumber(allocationRemainder, 0)}`}</dd>
              <dt>First buy</dt><dd>{draft.skipFirstBuy ? "Skipped" : `${draft.firstBuyWeth || "—"} WETH`}</dd>
              <dt>Step</dt><dd>{step + 1} of {STEPS.length} — {STEPS[step]}</dd>
            </dl>
            <p className="small muted">Draft autosaves in this browser{savedAt ? ` · last saved ${savedAt}` : ""}.</p>
          </details>
        </div>
      </div>
    </div>
  );
}
