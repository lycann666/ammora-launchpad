"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { APP_MODE, BLOCKED_CONFIG, CHAIN_ID, CHAIN_NAME, STANDARD_TARGET_RAW } from "@/lib/config";
import { formatNumber, shortAddress } from "@/lib/amounts";
import { Metric } from "@/components/ui";
import { useWallet } from "@/lib/wallet";
import { livePhase, progressPct, type LiveToken } from "@/lib/live";

/* ------------------------------------------------------------------ */
/* Types for the API responses                                         */
/* ------------------------------------------------------------------ */

interface HealthResponse {
  status: string;
  mode: string;
  chain: { id: number; name: string };
  sdk: string;
  time: string;
  services: Record<string, { status: string; detail: string }>;
}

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
    status: string;
  };
  proposal: Record<string, string>;
  reconciliation: { ok: boolean; reason?: string; code?: string };
  blockedConfig: {
    chainId: number;
    registry: string;
    configId: number;
    configHash: string;
    reason: string;
  };
  note: string;
}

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

interface BrandingSettings {
  appName: string;
  tagline: string;
  accent: string;
  socials: { label: string; url: string }[];
  supportEmail: string;
}

interface RecordedConfig {
  configId: number;
  configHash: string;
  recordedAt: string;
}

/* ------------------------------------------------------------------ */
/* Capability records — local copy of lib/sdk-adapters.ts capabilities() */
/* (that module imports the SDK, so it cannot be imported here).        */
/* ------------------------------------------------------------------ */

type CapabilityStatus = "available" | "blocked-by-deployment" | "blocked-by-configuration" | "setup-required";

interface CapabilityRecord {
  module: string;
  chain: number;
  generation: string;
  status: CapabilityStatus;
  reason: string;
  supportedOperations: string[];
}

const CAPABILITIES: CapabilityRecord[] = [
  {
    module: "launch-core", chain: CHAIN_ID, generation: "auto-route",
    status: "available",
    reason: "GIWA Sepolia auto-route deployment verified in SDK 0.3.9; curve reads, quotes and migration preflight use verified exports.",
    supportedOperations: ["curve-state", "quote", "migration-progress", "migration-preflight", "create (wallet review)", "graduate (wallet review)"],
  },
  {
    module: "vesting", chain: CHAIN_ID, generation: "auto-route",
    status: "available",
    reason: "Token-lock deployment present in the GIWA Sepolia profile (giwaSepoliaTokenLockDeployment).",
    supportedOperations: ["lock-read", "lock-create", "lock-claim"],
  },
  {
    module: "fee-vault", chain: CHAIN_ID, generation: "auto-route",
    status: "available",
    reason: "FeeVault claim builders verified in SDK 0.3.9; claims need the entitled caller and a wallet review.",
    supportedOperations: ["claim", "claim-for", "delegate", "batch-claim"],
  },
  {
    module: "arl", chain: CHAIN_ID, generation: "auto-route",
    status: "blocked-by-deployment",
    reason: "No ARL deployment is verified on GIWA Sepolia 91342 in this profile. The adapter stays gated until the operator verifies the ARL deployment addresses.",
    supportedOperations: [],
  },
  {
    module: "almm", chain: CHAIN_ID, generation: "auto-route",
    status: "blocked-by-deployment",
    reason: "No ALMM deployment is verified on GIWA Sepolia 91342 in this profile (the opt-in giwa-almm-unified-v1 profile is separate and unverified here). The adapter stays gated until the operator verifies it.",
    supportedOperations: [],
  },
  {
    module: "vaults", chain: CHAIN_ID, generation: "auto-route",
    status: "blocked-by-deployment",
    reason: "No Vault/Genesis deployment is verified on GIWA Sepolia 91342 in this profile.",
    supportedOperations: [],
  },
  {
    module: "staking", chain: CHAIN_ID, generation: "auto-route",
    status: "blocked-by-deployment",
    reason: "No staking deployment is verified on GIWA Sepolia 91342 in this profile.",
    supportedOperations: [],
  },
  {
    module: "presale-merkle", chain: CHAIN_ID, generation: "auto-route",
    status: "blocked-by-deployment",
    reason: "No presale or Merkle distribution deployment is verified on GIWA Sepolia 91342 in this profile.",
    supportedOperations: [],
  },
  {
    module: "stablecoin-liquidity", chain: CHAIN_ID, generation: "auto-route",
    status: "blocked-by-deployment",
    reason: "Stablecoin liquidity uses the opt-in giwa-almm-unified-v1 deployment profile, which is separate from the default SDK deployment assumptions and unverified here.",
    supportedOperations: [],
  },
  {
    module: "tradingview-advanced-charts", chain: CHAIN_ID, generation: "auto-route",
    status: "setup-required",
    reason: "Advanced Charts needs owner-authorized official TradingView charting-library assets. No price-history chart is shown: there is no authorized indexer for GIWA Sepolia price history, so token pages show live curve state instead of invented candles.",
    supportedOperations: [],
  },
  {
    module: "walletconnect", chain: CHAIN_ID, generation: "auto-route",
    status: "setup-required",
    reason: "WalletConnect needs the operator's project ID and correct origin/metadata configuration. Injected wallets (EIP-6963) work without it.",
    supportedOperations: ["injected-eip6963", "injected-eip1193"],
  },
  {
    module: "storage-cloudinary", chain: CHAIN_ID, generation: "auto-route",
    status: "setup-required",
    reason: "Cloudinary is the recommended image service, but no operator account is connected yet. Local storage is the active provider.",
    supportedOperations: [],
  },
];

/* ------------------------------------------------------------------ */
/* Storage providers — local copy of lib/storage-adapter.ts providerStates() */
/* (that module uses node:fs, so it cannot be imported here).          */
/* ------------------------------------------------------------------ */

interface StorageProvider {
  id: "local" | "cloudinary" | "supabase" | "pinata";
  name: string;
  role: string;
  status: "ready" | "not-connected";
  detail: string;
  setupUrl: string;
}

const STORAGE_PROVIDERS: StorageProvider[] = [
  {
    id: "local", name: "Local preview", role: "Default; no external account",
    status: "ready",
    detail: "Project-owned persistent files served by the local application. Local-only assets are labeled and kept across restarts. Localhost URLs cannot become live token metadata. Local file storage does not persist on serverless hosting.",
    setupUrl: "",
  },
  {
    id: "cloudinary", name: "Cloudinary", role: "Recommended image-service option",
    status: "not-connected",
    detail: "No operator account connected yet. Connect once in the operator setup: official console → product environment → server-side credentials, then Test connection.",
    setupUrl: "https://cloudinary.com/console",
  },
  {
    id: "supabase", name: "Supabase Storage", role: "Alternative when the app uses Supabase",
    status: "not-connected",
    detail: "No Supabase project connected yet. The adapter is implemented; it needs a bucket with public reads and restricted writes.",
    setupUrl: "https://supabase.com/dashboard",
  },
  {
    id: "pinata", name: "Pinata public IPFS", role: "Alternative for content-addressed storage",
    status: "not-connected",
    detail: "No Pinata account connected yet. The adapter is implemented; it needs a server-side JWT and public-network pinning.",
    setupUrl: "https://app.pinata.cloud/",
  },
];

/* ------------------------------------------------------------------ */

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "launches", label: "Launches" },
  { id: "configs", label: "Configs" },
  { id: "capabilities", label: "Capabilities" },
  { id: "data", label: "Data" },
  { id: "reconciliation", label: "Reconciliation" },
  { id: "branding", label: "Branding" },
  { id: "reports", label: "Reports" },
  { id: "deployment", label: "Deployment" },
  { id: "storage", label: "Storage" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function isTabId(value: string | null): value is TabId {
  return TABS.some((t) => t.id === value);
}

function statusBadge(status: string): string {
  if (status === "available" || status === "ok" || status === "verified") return "badge-green";
  if (status === "setup-required" || status === "seeding" || status === "pending") return "badge-amber";
  if (status === "blocked-by-deployment" || status === "blocked-by-configuration" || status === "error" || status === "reverted") return "badge-red";
  return "";
}

function OperatorContent() {
  const searchParams = useSearchParams();
  const { state: walletState, connect, sendTransaction } = useWallet();
  const walletAddress = walletState.status === "connected" ? walletState.address : null;
  const [tab, setTab] = useState<TabId>(() => {
    const fromUrl = searchParams.get("tab");
    return isTabId(fromUrl) ? fromUrl : "overview";
  });

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [policy, setPolicy] = useState<PolicyResponse | null>(null);
  const [policyError, setPolicyError] = useState<string | null>(null);
  const [ops, setOps] = useState<JournalEntry[] | null>(null);
  const [opsError, setOpsError] = useState<string | null>(null);
  const [tokens, setTokens] = useState<LiveToken[] | null>(null);
  const [tokensError, setTokensError] = useState<string | null>(null);
  const [lockCount, setLockCount] = useState<number | null>(null);

  // Branding / operator auth
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [passphrase, setPassphrase] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [branding, setBranding] = useState<BrandingSettings>({
    appName: "My Launchpad",
    tagline: "Launch, trade and graduate tokens on GIWA Sepolia.",
    accent: "#6d28d9",
    socials: [],
    supportEmail: "",
  });
  const [socialsText, setSocialsText] = useState("");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  // Deployment dry run
  const [dryRun, setDryRun] = useState<string[] | null>(null);
  const [dryRunBusy, setDryRunBusy] = useState(false);

  // Storage test
  const [storageResult, setStorageResult] = useState<Record<string, string>>({});
  const [storageBusy, setStorageBusy] = useState<string | null>(null);

  // Standard Config registration (Configs tab)
  const [recorded, setRecorded] = useState<RecordedConfig | null>(null);
  const [partnerRecipient, setPartnerRecipient] = useState("");
  const [leftoverReceiver, setLeftoverReceiver] = useState("");
  const [configBusy, setConfigBusy] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [configTx, setConfigTx] = useState<string | null>(null);
  const [recordId, setRecordId] = useState("");
  const [recordHash, setRecordHash] = useState("");
  const [recordBusy, setRecordBusy] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recordOk, setRecordOk] = useState<string | null>(null);

  const fetchHealth = useCallback(async () => {
    try {
      const res = await fetch("/api/health");
      if (!res.ok) throw new Error(`Health check returned ${res.status}`);
      setHealth((await res.json()) as HealthResponse);
      setHealthError(null);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : "Health check failed.");
    }
  }, []);

  const fetchPolicy = useCallback(async () => {
    try {
      const res = await fetch("/api/launch/policy");
      if (!res.ok) throw new Error(`Policy request returned ${res.status}`);
      setPolicy((await res.json()) as PolicyResponse);
      setPolicyError(null);
    } catch (err) {
      setPolicyError(err instanceof Error ? err.message : "Could not load the launch policy.");
    }
  }, []);

  const fetchOps = useCallback(async () => {
    try {
      const res = await fetch("/api/ops");
      if (!res.ok) throw new Error(`Operations request returned ${res.status}`);
      const data = (await res.json()) as { entries: JournalEntry[] };
      setOps(data.entries);
      setOpsError(null);
    } catch (err) {
      setOpsError(err instanceof Error ? err.message : "Could not load the operations journal.");
    }
  }, []);

  const fetchTokens = useCallback(async () => {
    try {
      const res = await fetch("/api/tokens?window=50000");
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Discovery scan failed.");
      setTokens(json.tokens as LiveToken[]);
      setTokensError(null);
      const locksRes = await fetch("/api/locks?window=50000");
      const locksJson = await locksRes.json();
      if (locksRes.ok && locksJson.ok) setLockCount((locksJson.locks as unknown[]).length);
    } catch (err) {
      setTokensError(err instanceof Error ? err.message : "Could not load launches.");
    }
  }, []);

  const fetchRecorded = useCallback(async () => {
    try {
      const res = await fetch("/api/operator/config/record");
      const json = await res.json();
      setRecorded((json.recorded as RecordedConfig | null) ?? null);
    } catch {
      // keep null
    }
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/operator/auth");
      const data = (await res.json()) as { authenticated: boolean };
      setAuthed(data.authenticated);
    } catch {
      setAuthed(false);
    }
  }, []);

  const fetchBranding = useCallback(async () => {
    try {
      const res = await fetch("/api/settings");
      if (!res.ok) return;
      const data = (await res.json()) as BrandingSettings;
      setBranding(data);
      setSocialsText(data.socials.map((s) => `${s.label} | ${s.url}`).join("\n"));
    } catch {
      // keep defaults
    }
  }, []);

  useEffect(() => {
    void fetchHealth();
    void fetchPolicy();
    void fetchTokens();
    void fetchRecorded();
    void checkAuth();
    void fetchBranding();
  }, [fetchHealth, fetchPolicy, fetchTokens, fetchRecorded, checkAuth, fetchBranding]);

  useEffect(() => {
    if (tab === "reconciliation") void fetchOps();
    if (tab === "data" || tab === "deployment") void fetchHealth();
  }, [tab, fetchOps, fetchHealth]);

  function selectTab(next: TabId) {
    setTab(next);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", next);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // ignore
    }
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/operator/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passphrase }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setAuthError(data.error ?? "Sign-in failed.");
        return;
      }
      setPassphrase("");
      setAuthed(true);
    } catch {
      setAuthError("Sign-in failed. Try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleBrandingSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveState("saving");
    setSaveError(null);
    const socials = socialsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, url] = line.split("|").map((s) => s.trim());
        return { label: label ?? "", url: url ?? "" };
      })
      .filter((s) => s.url.startsWith("https://"));
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...branding, socials }),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; settings?: BrandingSettings };
      if (!res.ok || !data.ok) {
        setSaveState("error");
        setSaveError(data.error ?? "Could not save branding.");
        return;
      }
      if (data.settings) {
        setBranding(data.settings);
        setSocialsText(data.settings.socials.map((s) => `${s.label} | ${s.url}`).join("\n"));
      }
      setSaveState("saved");
    } catch {
      setSaveState("error");
      setSaveError("Could not save branding.");
    }
  }

  async function buildStandardConfig() {
    if (!walletAddress) {
      setConfigError("Connect the operator wallet first.");
      return;
    }
    setConfigBusy(true);
    setConfigError(null);
    setConfigTx(null);
    try {
      const res = await fetch("/api/operator/config/build", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partnerRecipient, leftoverReceiver }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Could not build the Config transaction.");
      const hash = await sendTransaction({ to: json.tx.to, data: json.tx.data, value: "0x0" });
      setConfigTx(hash);
      void fetchPolicy();
    } catch (err) {
      setConfigError(err instanceof Error ? err.message : "Config registration failed.");
    } finally {
      setConfigBusy(false);
    }
  }

  async function recordConfig() {
    setRecordBusy(true);
    setRecordError(null);
    setRecordOk(null);
    try {
      const res = await fetch("/api/operator/config/record", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ configId: Number(recordId), configHash: recordHash.trim() }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "Could not record the Config.");
      setRecorded(json.recorded as RecordedConfig);
      setRecordOk(`Config #${json.recorded.configId} recorded as the Standard profile. Create is now available.`);
      void fetchPolicy();
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : "Recording failed.");
    } finally {
      setRecordBusy(false);
    }
  }

  function downloadReport() {
    const report = {
      generatedAt: new Date().toISOString(),
      app: "My Launchpad",
      mode: APP_MODE,
      chain: { id: CHAIN_ID, name: CHAIN_NAME },
      counts: {
        tokens: tokens?.length ?? 0,
        launches: tokens?.length ?? 0,
        locks: lockCount,
        graduated: tokens?.filter((t) => livePhase(t) === "graduated").length ?? 0,
        nearGraduation: tokens?.filter((t) => livePhase(t) === "near").length ?? 0,
        onCurve: tokens?.filter((t) => livePhase(t) === "curve").length ?? 0,
      },
      standardTargetRaw: STANDARD_TARGET_RAW.toString(),
      blockedConfig: BLOCKED_CONFIG,
      recordedConfig: recorded,
      capabilities: CAPABILITIES.map((c) => ({ module: c.module, status: c.status })),
      health: health
        ? { status: health.status, time: health.time, services: health.services }
        : null,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `my-launchpad-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function runDryRun() {
    setDryRunBusy(true);
    setDryRun(null);
    const lines: string[] = [];
    lines.push("Build: OK (this page is served by the running Next.js build).");
    try {
      const res = await fetch("/api/health");
      if (res.ok) {
        const h = (await res.json()) as HealthResponse;
        lines.push(`Health: OK (status ${h.status}, mode ${h.mode}, chain ${h.chain.name} ${h.chain.id}).`);
        for (const [name, svc] of Object.entries(h.services)) {
          lines.push(`Service ${name}: ${svc.status} — ${svc.detail}`);
        }
      } else {
        lines.push(`Health: FAILED (HTTP ${res.status}).`);
      }
    } catch {
      lines.push("Health: FAILED (could not reach /api/health).");
    }
    lines.push(`Seed: ${health?.services.database.status === "ok" ? "OK" : "check /api/health — seed may not be applied yet"}.`);
    const registeredId = policy?.defaultProfile.registeredConfigId ?? null;
    lines.push(`Registered Config: ${registeredId === null ? "none — Create is unavailable until the operator registers and records a Standard Config" : `#${registeredId}`}.`);
    lines.push(`Mode: ${APP_MODE.toUpperCase()} / live.`);
    lines.push("Missing connections: hosting provider not connected; storage provider not connected (local only); WalletConnect project ID not set.");
    lines.push("Dry run complete: no deployment was started and nothing was changed.");
    setDryRun(lines);
    setDryRunBusy(false);
  }

  async function testLocalStorage() {
    setStorageBusy("local");
    try {
      const payload = {
        name: "Storage test",
        symbol: "TEST",
        description: "Operator storage connection test — not a real token.",
      };
      const post = await fetch("/api/metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!post.ok) {
        setStorageResult((r) => ({ ...r, local: `FAIL — POST /api/metadata returned ${post.status}.` }));
        return;
      }
      const stored = (await post.json()) as { uri: string; id: string };
      const get = await fetch(stored.uri);
      if (!get.ok) {
        setStorageResult((r) => ({ ...r, local: `FAIL — stored as ${stored.uri} but GET returned ${get.status}.` }));
        return;
      }
      const back = (await get.json()) as { name?: string; symbol?: string };
      if (back.name === "Storage test" && back.symbol === "TEST") {
        setStorageResult((r) => ({ ...r, local: `PASS — round trip OK. Stored at ${stored.uri} and read back successfully.` }));
      } else {
        setStorageResult((r) => ({ ...r, local: `FAIL — read back different content from ${stored.uri}.` }));
      }
    } catch (err) {
      setStorageResult((r) => ({
        ...r,
        local: `FAIL — ${err instanceof Error ? err.message : "connection test failed."}`,
      }));
    } finally {
      setStorageBusy(null);
    }
  }

  const graduated = tokens?.filter((t) => livePhase(t) === "graduated").length ?? 0;
  const near = tokens?.filter((t) => livePhase(t) === "near").length ?? 0;

  return (
    <div className="container page">
      <h1>Operator</h1>
      <p className="muted">Operator workspace — configuration, data, reconciliation and deployment. All figures are read live from GIWA Sepolia.</p>

      <div className="notice notice-amber">
        Operator actions need an authenticated operator session. Visitors can view this screen but cannot change settings or deploy.
      </div>

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            className={tab === t.id ? "active" : ""}
            aria-selected={tab === t.id}
            onClick={() => selectTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <section>
          <div className="grid grid-4">
            <div className="card"><Metric label="Tokens" value={tokens === null ? "…" : String(tokens.length)} sub="Live launches found" /></div>
            <div className="card"><Metric label="Launches" value={tokens === null ? "…" : String(tokens.length)} sub={`${graduated} graduated · ${near} near graduation`} /></div>
            <div className="card"><Metric label="Locks" value={lockCount === null ? "…" : String(lockCount)} sub="Live TokenLocks found" /></div>
            <div className="card"><Metric label="Registered Config" value={policy?.defaultProfile.registeredConfigId === null || policy?.defaultProfile.registeredConfigId === undefined ? "None" : `#${policy.defaultProfile.registeredConfigId}`} sub={policy?.defaultProfile.status ?? ""} /></div>
          </div>
          {tokensError ? <div className="notice notice-red">{tokensError}</div> : null}
          <h2>Health summary</h2>
          {healthError ? (
            <div className="notice notice-red">{healthError}</div>
          ) : !health ? (
            <p className="muted">Loading health…</p>
          ) : (
            <div className="card">
              <dl className="kv">
                <dt>Status</dt>
                <dd><span className={`badge ${statusBadge(health.status)}`}>{health.status}</span></dd>
                <dt>Mode</dt>
                <dd>{health.mode}</dd>
                <dt>Chain</dt>
                <dd>{health.chain.name} ({health.chain.id})</dd>
                <dt>SDK</dt>
                <dd>{health.sdk}</dd>
                <dt>Checked at</dt>
                <dd className="mono small">{health.time}</dd>
              </dl>
              <div style={{ marginTop: 12 }}>
                <button type="button" className="btn btn-sm" onClick={() => void fetchHealth()}>
                  Refresh health
                </button>
              </div>
            </div>
          )}
        </section>
      ) : null}

      {tab === "launches" ? (
        <section>
          <h2>Launches</h2>
          <p className="muted small">Live launches found by the bounded discovery scan (last 50,000 blocks).</p>
          {tokensError ? (
            <div className="notice notice-red">{tokensError}</div>
          ) : tokens === null ? (
            <p className="muted">Scanning…</p>
          ) : tokens.length === 0 ? (
            <div className="notice">No launches found in the scanned range.</div>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Symbol</th>
                    <th>Phase</th>
                    <th className="num">Progress</th>
                    <th className="num">Reserve / target (WETH)</th>
                  </tr>
                </thead>
                <tbody>
                  {tokens.map((t) => (
                    <tr key={t.address}>
                      <td>
                        <Link href={`/launch/${CHAIN_ID}/${t.address}`}>{t.name}</Link>
                      </td>
                      <td>{t.symbol}</td>
                      <td>{livePhase(t)}</td>
                      <td className="num">{progressPct(t).toFixed(1)}%</td>
                      <td className="num">
                        {formatNumber(t.quoteReserveWeth, 2)} / {formatNumber(t.targetWeth, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-sm" onClick={() => void fetchTokens()}>
              Re-scan
            </button>
          </div>
        </section>
      ) : null}

      {tab === "configs" ? (
        <section>
          <h2>Launch configs</h2>
          {policyError ? (
            <div className="notice notice-red">{policyError}</div>
          ) : !policy ? (
            <p className="muted">Loading policy…</p>
          ) : (
            <>
              <div className="card">
                <h3 style={{ marginTop: 0 }}>{policy.defaultProfile.label}</h3>
                <dl className="kv">
                  <dt>Profile ID</dt>
                  <dd className="mono">{policy.defaultProfile.id}</dd>
                  <dt>Status</dt>
                  <dd><span className="badge badge-amber">{policy.defaultProfile.status}</span></dd>
                  <dt>Quote asset</dt>
                  <dd>{policy.defaultProfile.quoteSymbol} ({policy.defaultProfile.quoteDecimals} decimals)</dd>
                  <dt>Target</dt>
                  <dd>{policy.defaultProfile.targetHuman} WETH — {policy.defaultProfile.metric}</dd>
                  <dt>Raw target</dt>
                  <dd className="mono">{policy.defaultProfile.migrationQuoteThresholdRaw}</dd>
                  <dt>Registered Config ID</dt>
                  <dd>{policy.defaultProfile.registeredConfigId === null ? "null — no Config registered yet" : String(policy.defaultProfile.registeredConfigId)}</dd>
                </dl>
                <h3>Reconciliation</h3>
                {policy.reconciliation.ok ? (
                  <div className="notice notice-green">
                    Reconciliation passed: supply, migration base, locked allocations and quote
                    capacity reconcile against the Standard 6.5 WETH target.
                  </div>
                ) : (
                  <div className="notice notice-red">
                    <strong>{policy.reconciliation.code ?? "RECONCILIATION_FAILED"}</strong>
                    <div className="small" style={{ marginTop: 4 }}>{policy.reconciliation.reason}</div>
                  </div>
                )}
                <h3>Proposal budget (raw units)</h3>
                <dl className="kv">
                  <dt>Total supply</dt>
                  <dd className="mono">{policy.proposal.totalSupplyRaw} ({policy.proposal.totalSupplyHuman} tokens, {policy.proposal.decimals} decimals)</dd>
                  <dt>Sale allocation</dt>
                  <dd className="mono">{policy.proposal.saleAllocationRaw}</dd>
                  <dt>Migration base required</dt>
                  <dd className="mono">{policy.proposal.migrationBaseRequiredRaw}</dd>
                  <dt>Locked base total</dt>
                  <dd className="mono">{policy.proposal.lockedBaseTotalRaw}</dd>
                  <dt>Quote capacity</dt>
                  <dd className="mono">{policy.proposal.quoteCapacityRaw}</dd>
                  <dt>Migration quote required</dt>
                  <dd className="mono">{policy.proposal.migrationQuoteRequiredRaw}</dd>
                  <dt>Migration fee</dt>
                  <dd className="mono">{policy.proposal.migrationFeeRaw}</dd>
                </dl>
                <p className="muted small">{policy.note}</p>
                <p className="muted small">
                  Standard target raw value: <span className="mono">{STANDARD_TARGET_RAW.toString()}</span>
                </p>
              </div>

              <h2>Register the Standard Config</h2>
              <div className="card">
                <p className="muted small">
                  Step 1 — register a Standard 6.5 WETH Config on the Registry. The sending wallet
                  becomes the Config owner. Step 2 — record the new Config ID and hash below so
                  Create can use it. Until a Standard Config is recorded, Create stays unavailable.
                </p>
                {recorded ? (
                  <div className="notice notice-green">
                    Recorded Standard Config: #{recorded.configId} · hash{" "}
                    <span className="mono small">{recorded.configHash}</span> · recorded {recorded.recordedAt}
                  </div>
                ) : (
                  <div className="notice notice-amber">No Standard Config is recorded yet — Create is unavailable.</div>
                )}
                <label className="field" htmlFor="op-partner">Partner recipient (receives the partner share)</label>
                <input
                  id="op-partner"
                  className="input mono"
                  value={partnerRecipient}
                  onChange={(e) => setPartnerRecipient(e.target.value)}
                  placeholder="0x…"
                />
                <label className="field" htmlFor="op-leftover">Leftover receiver</label>
                <input
                  id="op-leftover"
                  className="input mono"
                  value={leftoverReceiver}
                  onChange={(e) => setLeftoverReceiver(e.target.value)}
                  placeholder="0x…"
                />
                <p className="field-hint">
                  Both addresses are supplied by you, the operator — they are never prefilled with
                  Config #6&apos;s owner. The Config is built from the Standard 6.5 WETH profile
                  (supply 1,000,000,000 · sale 800,000,000 · migration reserve 150,000,000 · locked
                  50,000,000 · quote capacity 7 WETH · migration fee 0.1 WETH).
                </p>
                {configError ? <div className="notice notice-red">{configError}</div> : null}
                {configTx ? (
                  <div className="notice notice-green">
                    Config registration transaction sent: <span className="mono small">{configTx}</span> — wait for
                    confirmation, then record the new Config ID below.
                  </div>
                ) : null}
                {!walletAddress ? (
                  <button type="button" className="btn btn-primary" onClick={() => void connect()}>Connect operator wallet</button>
                ) : (
                  <button type="button" className="btn btn-primary" disabled={configBusy} onClick={() => void buildStandardConfig()}>
                    {configBusy ? "Waiting for wallet…" : "Register Standard Config (wallet review)"}
                  </button>
                )}
              </div>

              <div className="card" style={{ marginTop: 16 }}>
                <h3 style={{ marginTop: 0 }}>Record a registered Config</h3>
                <p className="muted small">
                  After the registration transaction confirms, find the new Config ID from the
                  ConfigRegisteredV4 event in the transaction receipt and paste it here with its
                  config hash. The server re-reads the Config live first — a blocked Config, a hash
                  mismatch, or a non-Standard target is refused.
                </p>
                <label className="field" htmlFor="op-record-id">Config ID</label>
                <input
                  id="op-record-id"
                  className="input"
                  inputMode="numeric"
                  value={recordId}
                  onChange={(e) => setRecordId(e.target.value)}
                  placeholder="e.g. 120"
                />
                <label className="field" htmlFor="op-record-hash">Config hash (0x + 64 hex)</label>
                <input
                  id="op-record-hash"
                  className="input mono"
                  value={recordHash}
                  onChange={(e) => setRecordHash(e.target.value)}
                  placeholder="0x…"
                />
                {recordError ? <div className="notice notice-red">{recordError}</div> : null}
                {recordOk ? <div className="notice notice-green">{recordOk}</div> : null}
                <div style={{ marginTop: 12 }}>
                  <button type="button" className="btn btn-primary" disabled={recordBusy} onClick={() => void recordConfig()}>
                    {recordBusy ? "Verifying on-chain…" : "Record Config"}
                  </button>
                </div>
              </div>

              <h2>Blocked Config #6</h2>
              <div className="card">
                <span className="badge badge-red">Blocked — never usable for new launches</span>
                <dl className="kv" style={{ marginTop: 12 }}>
                  <dt>Chain</dt>
                  <dd>{policy.blockedConfig.chainId}</dd>
                  <dt>Registry</dt>
                  <dd className="mono">{policy.blockedConfig.registry}</dd>
                  <dt>Config ID</dt>
                  <dd>{policy.blockedConfig.configId}</dd>
                  <dt>Config hash</dt>
                  <dd className="mono" style={{ wordBreak: "break-all" }}>{policy.blockedConfig.configHash}</dd>
                  <dt>Reason</dt>
                  <dd>{policy.blockedConfig.reason}</dd>
                </dl>
                <div className="notice notice-amber">
                  Operator setup action: choose or register a different, fully reconciled Config
                  for new launches. Do not re-enable Config #6 — it reached its 0.05 WETH target
                  but cannot graduate because its graduation pool is missing the base inventory it
                  needs.
                </div>
              </div>
            </>
          )}
        </section>
      ) : null}

      {tab === "capabilities" ? (
        <section>
          <h2>Capabilities</h2>
          <p className="muted small">
            One record per feature family, for chain {CHAIN_ID} ({CHAIN_NAME}), generation
            auto-route. A blocked or setup-required module is gated in the app — it is shown as
            unavailable rather than run.
          </p>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Status</th>
                  <th>Reason</th>
                  <th>Supported operations</th>
                </tr>
              </thead>
              <tbody>
                {CAPABILITIES.map((c) => (
                  <tr key={c.module}>
                    <td className="mono strong">{c.module}</td>
                    <td><span className={`badge ${statusBadge(c.status)}`}>{c.status}</span></td>
                    <td style={{ whiteSpace: "normal", minWidth: 320 }}>{c.reason}</td>
                    <td style={{ whiteSpace: "normal" }}>
                      {c.supportedOperations.length > 0 ? c.supportedOperations.join(", ") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === "data" ? (
        <section>
          <h2>Data</h2>
          {healthError ? (
            <div className="notice notice-red">{healthError}</div>
          ) : !health ? (
            <p className="muted">Loading health…</p>
          ) : (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Services</h3>
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Service</th>
                      <th>Status</th>
                      <th>Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(health.services).map(([name, svc]) => (
                      <tr key={name}>
                        <td className="strong">{name}</td>
                        <td><span className={`badge ${statusBadge(svc.status)}`}>{svc.status}</span></td>
                        <td style={{ whiteSpace: "normal" }}>{svc.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted small" style={{ marginTop: 12 }}>
                Last indexed: see the database service detail above.
              </p>
            </div>
          )}
          <div className="card" style={{ marginTop: 16 }}>
            <h3 style={{ marginTop: 0 }}>Bounded discovery</h3>
            <p>
              Discovery is bounded on purpose: each scan reads LaunchCreated events from the launch
              factory over a fixed block window (up to 50,000 blocks) via eth_getLogs, then enriches
              each launch with a live curve read. That keeps indexing fast and cheap. A launch
              created before the scanned window is not shown until the window covers it — open it
              directly by token address instead.
            </p>
            <p className="muted small">
              No crawler runs continuously. Scans run on demand when a page that needs them loads.
            </p>
          </div>
        </section>
      ) : null}

      {tab === "reconciliation" ? (
        <section>
          <h2>Reconciliation — operations journal</h2>
          <p className="muted small">
            Every recorded operation, newest first. The journal is the source of truth for what was
            attempted — never resend an operation from an unknown outcome.
          </p>
          {opsError ? (
            <div className="notice notice-red">{opsError}</div>
          ) : ops === null ? (
            <p className="muted">Loading journal…</p>
          ) : ops.length === 0 ? (
            <div className="notice">No operations have been recorded yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Operation</th>
                    <th>Sender</th>
                    <th>Hash</th>
                    <th>Status</th>
                    <th>Detail</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {ops.map((op) => (
                    <tr key={op.id}>
                      <td className="mono small">{op.id}</td>
                      <td>{op.operation}</td>
                      <td className="mono small">{shortAddress(op.sender)}</td>
                      <td className="mono small">{op.hash ? shortAddress(op.hash) : "—"}</td>
                      <td><span className={`badge ${statusBadge(op.status)}`}>{op.status}</span></td>
                      <td style={{ whiteSpace: "normal" }}>{op.detail || "—"}</td>
                      <td className="small">{op.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn btn-sm" onClick={() => void fetchOps()}>
              Refresh journal
            </button>
          </div>
        </section>
      ) : null}

      {tab === "branding" ? (
        <section>
          <h2>Branding</h2>
          <p className="muted small">
            Branding changes presentation only; they never rewrite on-chain economics.
          </p>
          {authed === null ? (
            <p className="muted">Checking operator session…</p>
          ) : !authed ? (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Operator sign-in required</h3>
              <p className="muted">
                Branding is saved through the operator settings API, which needs an authenticated
                operator session. Visitors can view this screen but cannot save changes.
              </p>
              <form onSubmit={(e) => void handleSignIn(e)}>
                <label className="field" htmlFor="operator-passphrase">Operator passphrase</label>
                <input
                  id="operator-passphrase"
                  className="input"
                  type="password"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <p className="field-hint">
                  The passphrase is checked server-side only. Never share it, and never paste a
                  seed phrase or private key here.
                </p>
                {authError ? <p className="field-error">{authError}</p> : null}
                <div style={{ marginTop: 12 }}>
                  <button type="submit" className="btn btn-primary" disabled={authBusy}>
                    {authBusy ? "Signing in…" : "Sign in as operator"}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="card">
              <div className="notice notice-green">
                Signed in as the operator. Branding changes apply to presentation only.
              </div>
              {saveState === "saved" ? (
                <div className="notice notice-green">
                  Branding saved. Current saved state: app name “{branding.appName}”, tagline
                  “{branding.tagline}”, accent {branding.accent}, support email{" "}
                  {branding.supportEmail || "(none)"}, {branding.socials.length} social link(s).
                </div>
              ) : null}
              {saveState === "error" && saveError ? (
                <div className="notice notice-red">{saveError}</div>
              ) : null}
              <form onSubmit={(e) => void handleBrandingSave(e)}>
                <label className="field" htmlFor="brand-name">App name</label>
                <input
                  id="brand-name"
                  className="input"
                  value={branding.appName}
                  onChange={(e) => setBranding({ ...branding, appName: e.target.value })}
                  maxLength={60}
                />
                <label className="field" htmlFor="brand-tagline">Tagline</label>
                <input
                  id="brand-tagline"
                  className="input"
                  value={branding.tagline}
                  onChange={(e) => setBranding({ ...branding, tagline: e.target.value })}
                  maxLength={160}
                />
                <label className="field" htmlFor="brand-accent">Accent color</label>
                <input
                  id="brand-accent"
                  className="input"
                  type="color"
                  value={branding.accent}
                  onChange={(e) => setBranding({ ...branding, accent: e.target.value })}
                  style={{ height: 40, padding: 4 }}
                />
                <p className="field-hint">Current accent: <span className="mono">{branding.accent}</span></p>
                <label className="field" htmlFor="brand-socials">Social links</label>
                <textarea
                  id="brand-socials"
                  className="textarea"
                  rows={4}
                  value={socialsText}
                  onChange={(e) => setSocialsText(e.target.value)}
                  placeholder={"X | https://x.com/example\nTelegram | https://t.me/example"}
                />
                <p className="field-hint">One per line, as “Label | https://…” (https links only).</p>
                <label className="field" htmlFor="brand-email">Support email</label>
                <input
                  id="brand-email"
                  className="input"
                  type="email"
                  value={branding.supportEmail}
                  onChange={(e) => setBranding({ ...branding, supportEmail: e.target.value })}
                  maxLength={120}
                />
                <div style={{ marginTop: 12 }}>
                  <button type="submit" className="btn btn-primary" disabled={saveState === "saving"}>
                    {saveState === "saving" ? "Saving…" : "Save branding"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </section>
      ) : null}

      {tab === "reports" ? (
        <section>
          <h2>Reports</h2>
          <div className="grid grid-4">
            <div className="card"><Metric label="Tokens" value={tokens === null ? "…" : String(tokens.length)} sub="Live launches" /></div>
            <div className="card"><Metric label="Launches" value={tokens === null ? "…" : String(tokens.length)} sub={`${graduated} graduated`} /></div>
            <div className="card"><Metric label="Locks" value={lockCount === null ? "…" : String(lockCount)} sub="Live TokenLocks" /></div>
            <div className="card"><Metric label="Registered Config" value={policy?.defaultProfile.registeredConfigId === null || policy?.defaultProfile.registeredConfigId === undefined ? "None" : `#${policy.defaultProfile.registeredConfigId}`} sub="Standard profile" /></div>
          </div>
          {tokensError ? <div className="notice notice-red">{tokensError}</div> : null}
          <div className="card" style={{ marginTop: 16 }}>
            <h3 style={{ marginTop: 0 }}>Download a JSON report</h3>
            <p className="muted">
              Downloads the live counts above, the Standard target, the blocked Config identity, the
              recorded Config, the capability statuses and the latest health snapshot as a JSON file.
              The report is generated in your browser from the data on this page — no report is
              stored on the server.
            </p>
            <button type="button" className="btn btn-primary" onClick={downloadReport}>
              Download JSON report
            </button>
          </div>
        </section>
      ) : null}

      {tab === "deployment" ? (
        <section>
          <h2>Deployment</h2>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Readiness checklist</h3>
            <ul>
              <li>Build: OK — this page is served by the running Next.js build.</li>
              <li>
                Health:{" "}
                {health ? (
                  <span className={`badge ${statusBadge(health.status)}`}>{health.status}</span>
                ) : healthError ? (
                  <span className="badge badge-red">failed to load</span>
                ) : (
                  "loading…"
                )}
              </li>
              <li>
                Seed:{" "}
                {health
                  ? `${health.services.database.status} — ${health.services.database.detail}`
                  : "loading…"}
              </li>
              <li>Registered Config: {policy?.defaultProfile.registeredConfigId === null || policy?.defaultProfile.registeredConfigId === undefined ? "none — Create is unavailable until the operator registers and records a Standard Config" : `#${policy.defaultProfile.registeredConfigId}`}</li>
              <li>Mode: {APP_MODE.toUpperCase()} / live.</li>
              <li>Missing connections: hosting provider not connected; storage provider not connected (local only); WalletConnect project ID not set.</li>
            </ul>
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h3 style={{ marginTop: 0 }}>Costs</h3>
            <p>
              No costs until a provider and paid plan are selected by the owner. The current build
              runs locally with local file storage, so there is nothing to pay for yet.
            </p>
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h3 style={{ marginTop: 0 }}>Dry run</h3>
            <p className="muted">
              Runs the readiness checklist client-side against the live health endpoint. It starts
              no deployment and changes nothing.
            </p>
            <button type="button" className="btn" onClick={() => void runDryRun()} disabled={dryRunBusy}>
              {dryRunBusy ? "Running…" : "Run dry run"}
            </button>
            {dryRun ? (
              <div className="notice notice-blue" style={{ marginTop: 12 }}>
                <strong>Dry-run result</strong>
                <ul style={{ margin: "8px 0 0" }}>
                  {dryRun.map((line) => (
                    <li key={line} className="small">{line}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h3 style={{ marginTop: 0 }}>Deploy</h3>
            <p className="muted">
              This app does not deploy itself. Deployment is done by the owner from the hosting
              provider (for example Vercel) using the repository — there is no deploy button here.
            </p>
            <p className="muted small">
              Rollback: a deployed release is rolled back by redeploying the previous known-good
              build from the hosting provider. Until a target is selected there is nothing to roll
              back.
            </p>
          </div>
        </section>
      ) : null}

      {tab === "storage" ? (
        <section>
          <h2>Storage providers</h2>
          <p className="muted small">
            Token images and metadata go to the configured storage provider. Local is the active
            provider; the others need an operator account connected first. Local file storage does
            not persist on serverless hosting.
          </p>
          <div className="grid grid-2">
            {STORAGE_PROVIDERS.map((p) => (
              <div key={p.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <span className="strong" style={{ fontSize: 16 }}>{p.name}</span>
                  <span className={`badge ${p.status === "ready" ? "badge-green" : "badge-amber"}`}>
                    {p.status === "ready" ? "Ready" : "Not connected"}
                  </span>
                </div>
                <p className="small muted">{p.role}</p>
                <p className="small">{p.detail}</p>
                {p.setupUrl ? (
                  <p className="small">
                    Setup:{" "}
                    <a href={p.setupUrl} target="_blank" rel="noreferrer">
                      {p.setupUrl}
                    </a>
                  </p>
                ) : null}
                {p.id === "local" ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => void testLocalStorage()}
                      disabled={storageBusy === "local"}
                    >
                      {storageBusy === "local" ? "Testing…" : "Test connection"}
                    </button>
                    {storageResult.local ? (
                      <div
                        className={`notice ${storageResult.local.startsWith("PASS") ? "notice-green" : "notice-red"}`}
                        style={{ marginTop: 12 }}
                      >
                        {storageResult.local}
                      </div>
                    ) : (
                      <p className="field-hint">
                        Posts a tiny test JSON to /api/metadata and reads it back to prove the
                        round trip works.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        setStorageResult((r) => ({
                          ...r,
                          [p.id]: `Not connected — connect an account first at ${p.setupUrl}, then use Test connection. No credentials are entered in this browser.`,
                        }))
                      }
                    >
                      Test connection
                    </button>
                    {storageResult[p.id] ? (
                      <div className="notice notice-amber" style={{ marginTop: 12 }}>
                        {storageResult[p.id]}
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <p className="muted small" style={{ marginTop: 24 }}>
        Operator workspace — changes need an authenticated operator session. See <Link href="/help">Help</Link> for how features work.
      </p>
    </div>
  );
}

export default function OperatorPage() {
  return (
    <Suspense fallback={<div className="container page"><h1>Operator</h1><p className="muted">Loading…</p></div>}>
      <OperatorContent />
    </Suspense>
  );
}
