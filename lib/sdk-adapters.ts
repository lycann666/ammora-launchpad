// Application SDK adapters — thin typed wrappers over verified
// @ammora-protocol/sdk 0.3.9 exports. No invented SDK methods.
// LIVE-ONLY: every read below hits GIWA Sepolia RPC. If a read fails the
// caller gets an error, never invented numbers.
//
// IMPORTANT (verified live 2026-11-29): the legacy ALCClient is a V3 client
// (segmentedBondingCurveV3Abi) and its getState() reverts on every V4 curve
// on GIWA Sepolia. V4 curves MUST be read with AmmoraV4LaunchCurveClient
// (ammoraLaunchPoolV4Abi). The old ALCClient path is gone.

import {
  AmmoraV4LaunchCurveClient,
  ammoraLaunchConfigRegistryV4Abi,
  ammoraLaunchFactoryV4Abi,
  ammoraTokenLockAbi,
  ammoraTokenLockFactoryAbi,
  giwaSepoliaAutoRouteDeployment,
  giwaSepoliaAutoRouteRuntimeHashes,
  giwaSepoliaTokenLockDeployment,
  verifyAmmoraDeploymentRuntime,
} from "@ammora-protocol/sdk";
import { createPublicClient, decodeEventLog, http, type Address, type PublicClient } from "viem";
import { CHAIN_ID, CHAIN_EXPLORER_URL, CHAIN_RPC_URL, BLOCKED_CONFIG, STANDARD_TARGET_RAW } from "./config";

export const giwaSepoliaChain = {
  id: CHAIN_ID,
  name: "GIWA Sepolia",
  nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [CHAIN_RPC_URL] } },
  blockExplorers: { default: { name: "GIWA Explorer", url: CHAIN_EXPLORER_URL } },
} as const;

export const LAUNCH_FACTORY = giwaSepoliaAutoRouteDeployment.contracts.launch.factory as Address;
export const CONFIG_REGISTRY = giwaSepoliaAutoRouteDeployment.contracts.launch.configRegistry as Address;
export const FEE_POLICY = giwaSepoliaAutoRouteDeployment.contracts.launch.feePolicy as Address;
export const GRADUATION_ADAPTER = giwaSepoliaAutoRouteDeployment.contracts.launch.graduationAdapter as Address;
// NOTE: the launch factory exposes feeVault() on-chain (read live when needed);
// the deployment catalog has no feeVault field, so no constant is invented here.
export const DEPLOYMENT_START_BLOCK = BigInt(giwaSepoliaAutoRouteDeployment.startBlock);
export const WETH_ADDRESS = giwaSepoliaAutoRouteDeployment.contracts.tokens.wrappedNative as Address;
export const TOKEN_LOCK_FACTORY = giwaSepoliaTokenLockDeployment.factory as Address;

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

export function v4CurveClient(client: PublicClient, curve: Address): AmmoraV4LaunchCurveClient {
  return new AmmoraV4LaunchCurveClient(client, curve, {
    launchFactory: LAUNCH_FACTORY,
    feePolicy: FEE_POLICY,
  });
}

export interface CurveState {
  curve: Address;
  configId: string;
  baseToken: Address;
  quoteToken: Address;
  creator: Address;
  status: number;
  statusLabel: "Active" | "Ready to migrate" | "Migrated" | "Unknown";
  sqrtPrice: string;
  currentFeeBps: number;
  baseReserve: string;
  quoteReserve: string;
  migrationQuoteThreshold: string;
  migrationBaseThreshold: string;
  canonicalPool: Address;
  postMigrationLiquidity: string;
  blockNumber: string;
  checkedAt: string;
}

export function statusLabel(status: number): CurveState["statusLabel"] {
  if (status === 3) return "Migrated";
  if (status === 2) return "Ready to migrate";
  if (status === 1 || status === 0) return "Active";
  return "Unknown";
}

/** Read a V4 bonding-curve's live state from GIWA Sepolia. */
export async function readCurveState(curve: Address): Promise<CurveState> {
  const client = getPublicClient();
  const v4 = v4CurveClient(client, curve);
  const [state, block] = await Promise.all([v4.getState(), client.getBlockNumber()]);
  return {
    curve,
    configId: state.configId.toString(),
    baseToken: state.baseToken,
    quoteToken: state.quoteToken,
    creator: state.creator,
    status: state.status,
    statusLabel: statusLabel(state.status),
    sqrtPrice: state.sqrtPrice.toString(),
    currentFeeBps: state.currentFeeBps,
    baseReserve: state.baseReserve.toString(),
    quoteReserve: state.quoteReserve.toString(),
    migrationQuoteThreshold: state.migrationQuoteThreshold.toString(),
    migrationBaseThreshold: state.migrationBaseThreshold.toString(),
    canonicalPool: state.canonicalPool,
    postMigrationLiquidity: state.postMigrationLiquidity.toString(),
    blockNumber: block.toString(),
    checkedAt: new Date().toISOString(),
  };
}

export interface CurveQuote {
  amountIn: string;
  amountOut: string;
  fee: string;
  baseForQuote: boolean;
  blockNumber: string;
}

/** Live exact-input quote from a V4 curve (read-only; not a trade). */
export async function quoteCurveExactInput(
  curve: Address,
  amountIn: bigint,
  baseForQuote: boolean,
): Promise<CurveQuote> {
  const client = getPublicClient();
  const v4 = v4CurveClient(client, curve);
  const [q, block] = await Promise.all([
    v4.quoteExactInput(amountIn, baseForQuote),
    client.getBlockNumber(),
  ]);
  return {
    amountIn: amountIn.toString(),
    amountOut: (q as { amountOut: bigint }).amountOut.toString(),
    fee: ((q as { fee?: bigint }).fee ?? 0n).toString(),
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
  status: number;
}

/** Migration readiness from live curve state (no signature). */
export async function readMigrationProgress(curve: Address): Promise<MigrationProgress> {
  const state = await readCurveState(curve);
  const current = BigInt(state.quoteReserve);
  const target = BigInt(state.migrationQuoteThreshold);
  const remaining = target > current ? target - current : 0n;
  const pct = target > 0n ? Number((current * 10000n) / target) / 100 : 0;
  return {
    ready: state.status === 2 || current >= target,
    progressPct: Math.min(100, pct),
    quoteReserve: state.quoteReserve,
    threshold: state.migrationQuoteThreshold,
    remaining: remaining.toString(),
    status: state.status,
  };
}

export interface PlannedSwap {
  to: Address;
  data: `0x${string}`;
  value: string;
  minimumAmountOut: string;
  quote: CurveQuote;
  approval: { token: string; spender: string; amount: string } | null;
}

export async function planSwapExactInput(args: {
  curve: Address;
  amountIn: bigint;
  baseForQuote: boolean;
  slippageBps: number;
  recipient: Address;
  deadline: bigint;
}): Promise<PlannedSwap> {
  const client = getPublicClient();
  const v4 = v4CurveClient(client, args.curve);
  const planned = await v4.planSwapExactInput({
    includedAmountIn: args.amountIn,
    baseForQuote: args.baseForQuote,
    allowPartialFill: false,
    slippageBps: args.slippageBps,
    recipient: args.recipient,
    deadline: args.deadline,
  });
  const tx = planned.transaction as { to: Address; data: `0x${string}`; value?: bigint };
  const approval = planned.approvalRequirement as unknown as
    | { token: Address; spender: Address; amount: bigint }
    | undefined;
  const quote = await quoteCurveExactInput(args.curve, args.amountIn, args.baseForQuote);
  return {
    to: tx.to,
    data: tx.data,
    value: (tx.value ?? 0n).toString(),
    minimumAmountOut: planned.quote.minimumAmountOut.toString(),
    quote,
    approval: approval
      ? { token: approval.token, spender: approval.spender, amount: approval.amount.toString() }
      : null,
  };
}

/** Plan a V4 graduation (migrate) transaction (unsigned, wallet review). */
export async function planGraduate(curve: Address): Promise<{ to: Address; data: `0x${string}`; value: string }> {
  const client = getPublicClient();
  const v4 = v4CurveClient(client, curve);
  const planned = await v4.planMigrateAtBlock(await client.getBlockNumber());
  const tx = planned.transaction as { to: Address; data: `0x${string}`; value?: bigint };
  return { to: tx.to, data: tx.data, value: (tx.value ?? 0n).toString() };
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

// ---- Registry reads (live) ----
export interface RegistryConfigRead {
  configId: number;
  configHash: string;
  enabled: boolean;
  quoteToken: Address;
  migrationQuoteThresholdRaw: string;
  migrationBaseThresholdRaw: string;
  totalSupplyRaw: string;
  tokenDecimals: number;
  owner: string;
  blockNumber: string;
}

export async function readRegistryConfig(configId: number): Promise<RegistryConfigRead> {
  const client = getPublicClient();
  const [cfg, hash, enabled, identity, block] = await Promise.all([
    client.readContract({ address: CONFIG_REGISTRY, abi: ammoraLaunchConfigRegistryV4Abi, functionName: "get", args: [BigInt(configId)] }),
    client.readContract({ address: CONFIG_REGISTRY, abi: ammoraLaunchConfigRegistryV4Abi, functionName: "configHash", args: [BigInt(configId)] }),
    client.readContract({ address: CONFIG_REGISTRY, abi: ammoraLaunchConfigRegistryV4Abi, functionName: "enabled", args: [BigInt(configId)] }),
    client.readContract({ address: CONFIG_REGISTRY, abi: ammoraLaunchConfigRegistryV4Abi, functionName: "getIdentity", args: [BigInt(configId)] }),
    client.getBlockNumber(),
  ]);
  const c = cfg as { quoteToken: Address; migrationQuoteThreshold: bigint; migrationBaseThreshold: bigint; totalSupply: bigint; tokenDecimals: number };
  const id = identity as { owner: Address };
  return {
    configId,
    configHash: hash as string,
    enabled: enabled as boolean,
    quoteToken: c.quoteToken,
    migrationQuoteThresholdRaw: c.migrationQuoteThreshold.toString(),
    migrationBaseThresholdRaw: c.migrationBaseThreshold.toString(),
    totalSupplyRaw: c.totalSupply.toString(),
    tokenDecimals: c.tokenDecimals,
    owner: id.owner,
    blockNumber: block.toString(),
  };
}

export async function readNextConfigId(): Promise<number> {
  const client = getPublicClient();
  const next = await client.readContract({
    address: CONFIG_REGISTRY,
    abi: ammoraLaunchConfigRegistryV4Abi,
    functionName: "nextConfigId",
    args: [],
  });
  return Number(next as bigint);
}

/** Live status of the blocked Config #6 (verified 2026-11-29: hash matches, enabled=false, threshold 0.05 WETH). */
export async function readBlockedConfigStatus(): Promise<RegistryConfigRead & { blocked: true; matchesBlockedHash: boolean }> {
  const read = await readRegistryConfig(BLOCKED_CONFIG.configId);
  return {
    ...read,
    blocked: true as const,
    matchesBlockedHash: read.configHash.toLowerCase() === BLOCKED_CONFIG.configHash.toLowerCase(),
  };
}

// ---- ERC20 metadata / balances ----
const ERC20_ABI = [
  { name: "name", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { name: "symbol", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "string" }] },
  { name: "decimals", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
  { name: "totalSupply", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  { name: "balanceOf", type: "function", stateMutability: "view", inputs: [{ name: "account", type: "address" }], outputs: [{ type: "uint256" }] },
] as const;

export interface TokenMeta { name: string; symbol: string; decimals: number; totalSupplyRaw: string }

export async function readTokenMeta(token: Address): Promise<TokenMeta> {
  const client = getPublicClient();
  const [name, symbol, decimals, totalSupply] = await Promise.all([
    client.readContract({ address: token, abi: ERC20_ABI, functionName: "name" }),
    client.readContract({ address: token, abi: ERC20_ABI, functionName: "symbol" }),
    client.readContract({ address: token, abi: ERC20_ABI, functionName: "decimals" }),
    client.readContract({ address: token, abi: ERC20_ABI, functionName: "totalSupply" }),
  ]);
  return { name: name as string, symbol: symbol as string, decimals: decimals as number, totalSupplyRaw: (totalSupply as bigint).toString() };
}

export async function readTokenBalance(token: Address, account: Address): Promise<string> {
  const client = getPublicClient();
  const bal = await client.readContract({ address: token, abi: ERC20_ABI, functionName: "balanceOf", args: [account] });
  return (bal as bigint).toString();
}

export async function curveForToken(token: Address): Promise<Address> {
  const client = getPublicClient();
  const curve = await client.readContract({
    address: LAUNCH_FACTORY,
    abi: ammoraLaunchFactoryV4Abi,
    functionName: "curveForToken",
    args: [token],
  });
  return curve as Address;
}

export async function tokenForCurve(curve: Address): Promise<Address> {
  const client = getPublicClient();
  const token = await client.readContract({
    address: LAUNCH_FACTORY,
    abi: ammoraLaunchFactoryV4Abi,
    functionName: "tokenForCurve",
    args: [curve],
  });
  return token as Address;
}

// ---- Bounded discovery (eth_getLogs, chunked, never unbounded) ----
export interface DiscoveredLaunch {
  token: Address;
  curve: Address;
  creator: Address;
  configId: number;
  configHash: string;
  name: string;
  symbol: string;
  description: string;
  blockNumber: string;
  txHash: string;
}

export interface DiscoveryResult {
  launches: DiscoveredLaunch[];
  fromBlock: string;
  toBlock: string;
  scannedBlocks: string;
  logCount: number;
  launchCreatedCount: number;
  blockNumber: string;
  checkedAt: string;
  note: string;
}

const CHUNK = 2000n;

/** Scan the launch factory for LaunchCreated events in a bounded range. */
export async function discoverLaunches(fromBlock: bigint, toBlock: bigint): Promise<DiscoveryResult> {
  const client = getPublicClient();
  const head = await client.getBlockNumber();
  const to = toBlock > head ? head : toBlock;
  const from = fromBlock < DEPLOYMENT_START_BLOCK ? DEPLOYMENT_START_BLOCK : fromBlock;
  if (from > to) throw new Error(`Invalid scan range: fromBlock ${from} is after toBlock ${to}.`);
  const launches: DiscoveredLaunch[] = [];
  let logCount = 0;
  for (let start = from; start <= to; start += CHUNK) {
    const end = start + CHUNK - 1n > to ? to : start + CHUNK - 1n;
    const logs = await client.getLogs({ address: LAUNCH_FACTORY, fromBlock: start, toBlock: end });
    logCount += logs.length;
    for (const log of logs) {
      try {
        const decoded = decodeEventLog({ abi: ammoraLaunchFactoryV4Abi, data: log.data, topics: log.topics });
        if (decoded.eventName !== "LaunchCreated") continue;
        const a = decoded.args as {
          token: Address; curve: Address; creator: Address;
          configId: bigint; configHash: string; metadataURI: string;
        };
        let name = ""; let symbol = ""; let description = "";
        if (a.metadataURI.startsWith("data:application/json,")) {
          try {
            const meta = JSON.parse(decodeURIComponent(a.metadataURI.slice("data:application/json,".length)));
            name = meta.name ?? ""; symbol = meta.symbol ?? ""; description = meta.description ?? "";
          } catch { /* keep empty — metadata is best-effort */ }
        }
        if (!name || !symbol) {
          try {
            const meta = await readTokenMeta(a.token);
            name = name || meta.name; symbol = symbol || meta.symbol;
          } catch { /* keep empty */ }
        }
        launches.push({
          token: a.token, curve: a.curve, creator: a.creator,
          configId: Number(a.configId), configHash: a.configHash,
          name, symbol, description,
          blockNumber: log.blockNumber.toString(), txHash: log.transactionHash,
        });
      } catch { /* non-LaunchCreated factory logs are skipped */ }
    }
  }
  return {
    launches,
    fromBlock: from.toString(),
    toBlock: to.toString(),
    scannedBlocks: (to - from + 1n).toString(),
    logCount,
    launchCreatedCount: launches.length,
    blockNumber: head.toString(),
    checkedAt: new Date().toISOString(),
    note: `Bounded eth_getLogs scan of the launch factory ${LAUNCH_FACTORY} in ${CHUNK}-block chunks. Full history starts at deployment block ${DEPLOYMENT_START_BLOCK.toString()}.`,
  };
}

// ---- Bounded wallet activity (Transfer + LaunchCreated) ----
export interface ActivityRow {
  kind: "transfer" | "launch-created" | "other";
  blockNumber: string;
  txHash: string;
  token?: string;
  from?: string;
  to?: string;
  valueRaw?: string;
  detail: string;
}

const ERC20_TRANSFER_ABI = [
  { name: "Transfer", type: "event", inputs: [
    { name: "from", type: "address", indexed: true },
    { name: "to", type: "address", indexed: true },
    { name: "value", type: "uint256", indexed: false },
  ] },
] as const;

export async function discoverWalletActivity(args: {
  address: Address;
  fromBlock: bigint;
  toBlock: bigint;
  token?: Address;
}): Promise<{ rows: ActivityRow[]; fromBlock: string; toBlock: string; scannedBlocks: string; blockNumber: string }> {
  const client = getPublicClient();
  const head = await client.getBlockNumber();
  const to = args.toBlock > head ? head : args.toBlock;
  const from = args.fromBlock < DEPLOYMENT_START_BLOCK ? DEPLOYMENT_START_BLOCK : args.fromBlock;
  const rows: ActivityRow[] = [];
  const tokens = args.token ? [args.token] : [];
  // LaunchCreated by this creator (factory logs).
  for (let start = from; start <= to; start += CHUNK) {
    const end = start + CHUNK - 1n > to ? to : start + CHUNK - 1n;
    const logs = await client.getLogs({ address: LAUNCH_FACTORY, fromBlock: start, toBlock: end });
    for (const log of logs) {
      try {
        const decoded = decodeEventLog({ abi: ammoraLaunchFactoryV4Abi, data: log.data, topics: log.topics });
        if (decoded.eventName !== "LaunchCreated") continue;
        const a = decoded.args as { token: Address; curve: Address; creator: Address; configId: bigint };
        if (a.creator.toLowerCase() !== args.address.toLowerCase()) continue;
        rows.push({ kind: "launch-created", blockNumber: log.blockNumber.toString(), txHash: log.transactionHash, token: a.token, detail: `Created launch ${a.token} (curve ${a.curve}, Config #${a.configId})` });
      } catch { /* skip */ }
    }
  }
  // ERC20 transfers for known tokens (discovered launches only — no global index).
  for (const token of tokens) {
    for (let start = from; start <= to; start += CHUNK) {
      const end = start + CHUNK - 1n > to ? to : start + CHUNK - 1n;
      const logs = await client.getLogs({ address: token, fromBlock: start, toBlock: end });
      for (const log of logs) {
        try {
          const decoded = decodeEventLog({ abi: ERC20_TRANSFER_ABI, data: log.data, topics: log.topics });
          const a = decoded.args as { from: Address; to: Address; value: bigint };
          if (a.from.toLowerCase() !== args.address.toLowerCase() && a.to.toLowerCase() !== args.address.toLowerCase()) continue;
          rows.push({
            kind: "transfer", blockNumber: log.blockNumber.toString(), txHash: log.transactionHash, token,
            from: a.from, to: a.to, valueRaw: a.value.toString(),
            detail: `${a.from.toLowerCase() === args.address.toLowerCase() ? "Sent" : "Received"} ${a.value.toString()} raw units of ${token}`,
          });
        } catch { /* skip */ }
      }
    }
  }
  rows.sort((a, b) => Number(BigInt(b.blockNumber) - BigInt(a.blockNumber)));
  return { rows, fromBlock: from.toString(), toBlock: to.toString(), scannedBlocks: (to - from + 1n).toString(), blockNumber: head.toString() };
}

// ---- TokenLock reads (real deployment) ----
export interface TokenLockState {
  lock: Address;
  creator: Address;
  recipient: Address;
  token: Address;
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

export async function readTokenLock(lock: Address): Promise<TokenLockState> {
  const client = getPublicClient();
  const abi = ammoraTokenLockAbi;
  const now = BigInt(Math.floor(Date.now() / 1000));
  const [
    creator, recipient, token, totalAmount, totalClaimed, totalRefunded,
    vestedAmount, claimable, vestingStartTime, cliffTime, endTime,
    frequency, cliffUnlockAmount, amountPerPeriod, numberOfPeriods,
    cancelled, completed, block,
  ] = await Promise.all([
    client.readContract({ address: lock, abi, functionName: "creator" }),
    client.readContract({ address: lock, abi, functionName: "recipient" }),
    client.readContract({ address: lock, abi, functionName: "token" }),
    client.readContract({ address: lock, abi, functionName: "totalAmount" }),
    client.readContract({ address: lock, abi, functionName: "totalClaimed" }),
    client.readContract({ address: lock, abi, functionName: "totalRefunded" }),
    client.readContract({ address: lock, abi, functionName: "vestedAmount", args: [now] }),
    client.readContract({ address: lock, abi, functionName: "claimable" }),
    client.readContract({ address: lock, abi, functionName: "vestingStartTime" }),
    client.readContract({ address: lock, abi, functionName: "cliffTime" }),
    client.readContract({ address: lock, abi, functionName: "endTime" }),
    client.readContract({ address: lock, abi, functionName: "frequency" }),
    client.readContract({ address: lock, abi, functionName: "cliffUnlockAmount" }),
    client.readContract({ address: lock, abi, functionName: "amountPerPeriod" }),
    client.readContract({ address: lock, abi, functionName: "numberOfPeriods" }),
    client.readContract({ address: lock, abi, functionName: "cancelled" }),
    client.readContract({ address: lock, abi, functionName: "completed" }),
    client.getBlockNumber(),
  ]);
  return {
    lock,
    creator: creator as Address,
    recipient: recipient as Address,
    token: token as Address,
    totalAmount: (totalAmount as bigint).toString(),
    totalClaimed: (totalClaimed as bigint).toString(),
    totalRefunded: (totalRefunded as bigint).toString(),
    vestedAmount: (vestedAmount as bigint).toString(),
    claimable: (claimable as bigint).toString(),
    vestingStartTime: (vestingStartTime as bigint).toString(),
    cliffTime: (cliffTime as bigint).toString(),
    endTime: (endTime as bigint).toString(),
    frequency: (frequency as bigint).toString(),
    cliffUnlockAmount: (cliffUnlockAmount as bigint).toString(),
    amountPerPeriod: (amountPerPeriod as bigint).toString(),
    numberOfPeriods: Number(numberOfPeriods),
    cancelled: cancelled as boolean,
    completed: completed as boolean,
    blockNumber: block.toString(),
  };
}

// ---- TokenLock discovery (bounded) ----
export interface DiscoveredLock {
  lock: Address;
  token: Address;
  creator: Address;
  recipient: Address;
  totalAmount: string;
  blockNumber: string;
  txHash: string;
}

export async function discoverTokenLocks(fromBlock: bigint, toBlock: bigint): Promise<{ locks: DiscoveredLock[]; fromBlock: string; toBlock: string; blockNumber: string }> {
  const client = getPublicClient();
  const head = await client.getBlockNumber();
  const to = toBlock > head ? head : toBlock;
  const from = fromBlock < DEPLOYMENT_START_BLOCK ? DEPLOYMENT_START_BLOCK : fromBlock;
  const locks: DiscoveredLock[] = [];
  for (let start = from; start <= to; start += CHUNK) {
    const end = start + CHUNK - 1n > to ? to : start + CHUNK - 1n;
    const logs = await client.getLogs({ address: TOKEN_LOCK_FACTORY, fromBlock: start, toBlock: end });
    for (const log of logs) {
      try {
        const decoded = decodeEventLog({ abi: ammoraTokenLockFactoryAbi, data: log.data, topics: log.topics });
        if (decoded.eventName !== "TokenLockCreated") continue;
        const a = decoded.args as { tokenLock: Address; creator: Address; recipient: Address; token: Address; totalAmount: bigint };
        locks.push({ lock: a.tokenLock, token: a.token, creator: a.creator, recipient: a.recipient, totalAmount: a.totalAmount.toString(), blockNumber: log.blockNumber.toString(), txHash: log.transactionHash });
      } catch { /* skip */ }
    }
  }
  return { locks, fromBlock: from.toString(), toBlock: to.toString(), blockNumber: head.toString() };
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
      reason: "GIWA Sepolia auto-route deployment (SDK 0.3.9); V4 curve reads, quotes, swaps and graduation use the verified V4 client and builders.",
      supportedOperations: ["curve-state", "quote", "migration-progress", "create (wallet review)", "graduate (wallet review)", "bounded-discovery"],
      checkedAt: NOW(),
    },
    {
      module: "vesting", chain: CHAIN_ID, generation: "auto-route",
      status: "available",
      reason: "Token-lock deployment present in the GIWA Sepolia profile (giwaSepoliaTokenLockDeployment, factory 0x191E814b1f4a6A66377775477671E7890c9Da799).",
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
      reason: "Advanced Charts needs owner-authorized official TradingView charting-library assets. No price-history chart is shown: there is no authorized indexer for GIWA Sepolia price history, so token pages show live curve state instead of invented candles.",
      supportedOperations: [],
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
      reason: "Cloudinary is the recommended image service, but no operator account is connected yet. Local file storage is the active provider; it does not persist on serverless hosting.",
      supportedOperations: [],
      checkedAt: NOW(),
    },
  ];
}

export { STANDARD_TARGET_RAW };
