// Application SDK adapters — thin typed wrappers over verified
// @ammora-protocol/sdk 0.3.9 exports. No invented SDK methods.
// DEMO mode never calls these; GIWA mode calls them for real reads.

import {
  ALCClient,
  giwaSepoliaAutoRouteDeployment,
  giwaSepoliaAutoRouteRuntimeHashes,
  verifyAmmoraDeploymentRuntime,
} from "@ammora-protocol/sdk";
import { createPublicClient, http, type Address, type PublicClient } from "viem";
import { CHAIN_ID, CHAIN_EXPLORER_URL, CHAIN_RPC_URL, BLOCKED_CONFIG } from "./config";

export const giwaSepoliaChain = {
  id: CHAIN_ID,
  name: "GIWA Sepolia",
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [CHAIN_RPC_URL] } },
  blockExplorers: { default: { name: "GIWA Explorer", url: CHAIN_EXPLORER_URL } },
} as const;

let _client: PublicClient | null = null;
export function getPublicClient(): PublicClient {
  if (!_client) {
    _client = createPublicClient({
      chain: giwaSepoliaChain,
      transport: http(CHAIN_RPC_URL, { timeout: 15_000 }),
    });
  }
  return _client;
}

export interface CurveState {
  curve: Address;
  baseToken: Address;
  quoteToken: Address;
  status: number;
  statusLabel: "Active" | "Ready to migrate" | "Migrated" | "Unknown";
  sqrtPrice: string;
  currentFeeBps: number;
  baseReserve: string;
  quoteReserve: string;
  migrationQuoteThreshold: string;
  migrationBaseThreshold: string;
  canonicalPool: Address;
  blockNumber: string;
  checkedAt: string;
}

export function statusLabel(status: number): CurveState["statusLabel"] {
  // Qualified V4 flow: status 2 = ready, status 3 = migrated.
  if (status === 3) return "Migrated";
  if (status === 2) return "Ready to migrate";
  if (status === 1 || status === 0) return "Active";
  return "Unknown";
}

/** Read a bonding-curve's live state from GIWA Sepolia. */
export async function readCurveState(curve: Address): Promise<CurveState> {
  const client = getPublicClient();
  const alc = new ALCClient(client, curve, BLOCKED_CONFIG.registry as Address);
  const [state, block] = await Promise.all([alc.getState(), client.getBlockNumber()]);
  return {
    curve,
    baseToken: state.baseToken,
    quoteToken: state.quoteToken,
    status: state.status,
    statusLabel: statusLabel(state.status),
    sqrtPrice: state.sqrtPrice.toString(),
    currentFeeBps: state.currentFeeBps,
    baseReserve: state.baseReserve.toString(),
    quoteReserve: state.quoteReserve.toString(),
    migrationQuoteThreshold: state.migrationQuoteThreshold.toString(),
    migrationBaseThreshold: state.migrationBaseThreshold.toString(),
    canonicalPool: state.canonicalPool,
    blockNumber: block.toString(),
    checkedAt: new Date().toISOString(),
  };
}

export interface CurveQuote {
  amountIn: string;
  amountOut: string;
  feeBps: number;
  baseForQuote: boolean;
  blockNumber: string;
}

/** Live exact-input quote from a curve (read-only; not a trade). */
export async function quoteCurveExactInput(
  curve: Address,
  amountIn: bigint,
  baseForQuote: boolean,
): Promise<CurveQuote> {
  const client = getPublicClient();
  const alc = new ALCClient(client, curve, BLOCKED_CONFIG.registry as Address);
  const [q, block] = await Promise.all([
    alc.quoteExactInput(amountIn, baseForQuote),
    client.getBlockNumber(),
  ]);
  return {
    amountIn: amountIn.toString(),
    amountOut: (q as { amountOut: bigint }).amountOut.toString(),
    feeBps: (q as { feeBps?: number }).feeBps ?? 0,
    baseForQuote,
    blockNumber: block.toString(),
  };
}

export interface MigrationProgress {
  ready: boolean;
  progressPct: number;
  quoteReserve: string;
  threshold: string;
  remaining: string;
  preflight: unknown;
}

/** Migration readiness: progress + preflight, without signing anything. */
export async function readMigrationProgress(curve: Address): Promise<MigrationProgress> {
  const client = getPublicClient();
  const alc = new ALCClient(client, curve, BLOCKED_CONFIG.registry as Address);
  const [progress, preflight] = await Promise.all([
    alc.getMigrationProgress(),
    alc.getMigrationPreflight(),
  ]);
  // getMigrationProgress() returns { status, ready, migrated,
  // usesQuoteThreshold, current, target, progressBps, canonicalPool }.
  const p = progress as {
    ready: boolean;
    current: bigint;
    target: bigint;
    progressBps: number;
  };
  const remaining = p.target > p.current ? p.target - p.current : 0n;
  const pct =
    p.target > 0n ? Number((p.current * 10000n) / p.target) / 100 : 0;
  return {
    ready: p.ready ?? p.current >= p.target,
    progressPct: Math.min(100, pct),
    quoteReserve: p.current.toString(),
    threshold: p.target.toString(),
    remaining: remaining.toString(),
    preflight,
  };
}

export interface DeploymentVerification {
  ok: boolean;
  chainId: number;
  blockNumber: string;
  detail: string;
  checkedAt: string;
}

/** Verify the GIWA Sepolia auto-route deployment runtime against pinned hashes. */
export async function verifyGiwaDeployment(): Promise<DeploymentVerification> {
  const client = getPublicClient();
  const block = await client.getBlockNumber();
  try {
    const result = await verifyAmmoraDeploymentRuntime(
      client,
      giwaSepoliaAutoRouteDeployment,
      block,
      giwaSepoliaAutoRouteRuntimeHashes,
    );
    return {
      ok: true,
      chainId: CHAIN_ID,
      blockNumber: block.toString(),
      detail: `Runtime verified at block ${block.toString()}: ${JSON.stringify(result).slice(0, 400)}`,
      checkedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ok: false,
      chainId: CHAIN_ID,
      blockNumber: block.toString(),
      detail: `Deployment runtime verification failed: ${err instanceof Error ? err.message : String(err)}`,
      checkedAt: new Date().toISOString(),
    };
  }
}

// ---- Capability records (one per feature family) ----
export type CapabilityStatus = "available" | "blocked-by-deployment" | "blocked-by-configuration" | "setup-required";

export interface Capability {
  module: string;
  chain: number;
  generation: string;
  status: CapabilityStatus;
  reason: string;
  supportedOperations: string[];
  checkedAt: string;
}

const NOW = () => new Date().toISOString();

export function capabilities(): Capability[] {
  return [
    {
      module: "launch-core", chain: CHAIN_ID, generation: "auto-route",
      status: "available",
      reason: "GIWA Sepolia auto-route deployment verified in SDK 0.3.9; curve reads, quotes and migration preflight use verified exports.",
      supportedOperations: ["curve-state", "quote", "migration-progress", "migration-preflight", "create (wallet review)", "graduate (wallet review)"],
      checkedAt: NOW(),
    },
    {
      module: "vesting", chain: CHAIN_ID, generation: "auto-route",
      status: "available",
      reason: "Token-lock deployment present in the GIWA Sepolia profile (giwaSepoliaTokenLockDeployment).",
      supportedOperations: ["lock-read", "lock-create", "lock-claim"],
      checkedAt: NOW(),
    },
    {
      module: "fee-vault", chain: CHAIN_ID, generation: "auto-route",
      status: "available",
      reason: "FeeVault claim builders verified in SDK 0.3.9; claims need the entitled caller and a wallet review.",
      supportedOperations: ["claim", "claim-for", "delegate", "batch-claim"],
      checkedAt: NOW(),
    },
    {
      module: "arl", chain: CHAIN_ID, generation: "auto-route",
      status: "blocked-by-deployment",
      reason: "No ARL deployment is verified on GIWA Sepolia 91342 in this profile. The adapter stays gated until the operator verifies the ARL deployment addresses.",
      supportedOperations: [],
      checkedAt: NOW(),
    },
    {
      module: "almm", chain: CHAIN_ID, generation: "auto-route",
      status: "blocked-by-deployment",
      reason: "No ALMM deployment is verified on GIWA Sepolia 91342 in this profile (the opt-in giwa-almm-unified-v1 profile is separate and unverified here). The adapter stays gated until the operator verifies it.",
      supportedOperations: [],
      checkedAt: NOW(),
    },
    {
      module: "vaults", chain: CHAIN_ID, generation: "auto-route",
      status: "blocked-by-deployment",
      reason: "No Vault/Genesis deployment is verified on GIWA Sepolia 91342 in this profile.",
      supportedOperations: [],
      checkedAt: NOW(),
    },
    {
      module: "staking", chain: CHAIN_ID, generation: "auto-route",
      status: "blocked-by-deployment",
      reason: "No staking deployment is verified on GIWA Sepolia 91342 in this profile.",
      supportedOperations: [],
      checkedAt: NOW(),
    },
    {
      module: "presale-merkle", chain: CHAIN_ID, generation: "auto-route",
      status: "blocked-by-deployment",
      reason: "No presale or Merkle distribution deployment is verified on GIWA Sepolia 91342 in this profile.",
      supportedOperations: [],
      checkedAt: NOW(),
    },
    {
      module: "stablecoin-liquidity", chain: CHAIN_ID, generation: "auto-route",
      status: "blocked-by-deployment",
      reason: "Stablecoin liquidity uses the opt-in giwa-almm-unified-v1 deployment profile, which is separate from the default SDK deployment assumptions and unverified here.",
      supportedOperations: [],
      checkedAt: NOW(),
    },
    {
      module: "tradingview-advanced-charts", chain: CHAIN_ID, generation: "auto-route",
      status: "setup-required",
      reason: "Advanced Charts needs owner-authorized official TradingView charting-library assets. The Lightweight Charts preview is shown instead and is labeled as a preview.",
      supportedOperations: ["lightweight-preview"],
      checkedAt: NOW(),
    },
    {
      module: "walletconnect", chain: CHAIN_ID, generation: "auto-route",
      status: "setup-required",
      reason: "WalletConnect needs the operator's project ID and correct origin/metadata configuration. Injected wallets (EIP-6963) work without it.",
      supportedOperations: ["injected-eip6963", "injected-eip1193"],
      checkedAt: NOW(),
    },
    {
      module: "storage-cloudinary", chain: CHAIN_ID, generation: "auto-route",
      status: "setup-required",
      reason: "Cloudinary is the recommended image service, but no operator account is connected yet. Local storage is the active provider in DEMO.",
      supportedOperations: [],
      checkedAt: NOW(),
    },
  ];
}
