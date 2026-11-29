// Keeper live-read verification for My Launchpad (LIVE mode, GIWA Sepolia).
// Run: node scripts/verify-live.mjs
// Reads, fresh from chain, with a block number attached to every result:
//   1. verifyAmmoraDeploymentRuntime (expect ok:false — feePolicy hash unpinned)
//   2. Registry: nextConfigId (config count) + Config #6 enabled/configHash
//   3. V4 curve state of the affected curve 0x5DBf... (Config #6's curve)
//   4. Bounded discovery: LaunchCreated scan of the last 2,000 blocks
// Nothing here sends a transaction. ESM-only (SDK 0.3.9 is ESM-only).
import {
  AmmoraV4LaunchCurveClient,
  ammoraLaunchConfigRegistryV4Abi,
  ammoraLaunchFactoryV4Abi,
  giwaSepoliaAutoRouteDeployment,
  giwaSepoliaAutoRouteRuntimeHashes,
  verifyAmmoraDeploymentRuntime,
} from "@ammora-protocol/sdk";
import { createPublicClient, decodeEventLog, http } from "viem";

const RPC = "https://sepolia-rpc.giwa.io";
const REGISTRY = "0x6d043014972b87406C4757a5f2d655A24e0b0aF9";
const BLOCKED_HASH = "0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667";
const AFFECTED_CURVE = "0x5DBf2731BF5F62Db48fF01f71c1cec87A6D49384";
const FACTORY = giwaSepoliaAutoRouteDeployment.contracts.launch.factory;
const FEE_POLICY = giwaSepoliaAutoRouteDeployment.contracts.launch.feePolicy;

const client = createPublicClient({
  chain: {
    id: 91342,
    name: "GIWA Sepolia",
    nativeCurrency: { name: "ETH", symbol: "ETH", decimals: 18 },
    rpcUrls: { default: { http: [RPC] } },
  },
  transport: http(RPC, { timeout: 15_000 }),
});

const out = {};
const head = await client.getBlockNumber();
out.headBlock = head.toString();
console.log(`Head block: ${head}`);

// 1. Deployment runtime verification (honest result, whatever it is).
try {
  const result = await verifyAmmoraDeploymentRuntime(
    client,
    giwaSepoliaAutoRouteDeployment,
    head,
    giwaSepoliaAutoRouteRuntimeHashes,
  );
  out.deploymentVerification = { ok: true, detail: JSON.stringify(result).slice(0, 500) };
  console.log("Deployment verification: OK");
} catch (err) {
  out.deploymentVerification = { ok: false, detail: err instanceof Error ? err.message : String(err) };
  console.log(`Deployment verification: FAILED — ${out.deploymentVerification.detail}`);
}

// 2. Registry reads.
const [nextConfigId, enabled6, hash6] = await Promise.all([
  client.readContract({ address: REGISTRY, abi: ammoraLaunchConfigRegistryV4Abi, functionName: "nextConfigId" }),
  client.readContract({ address: REGISTRY, abi: ammoraLaunchConfigRegistryV4Abi, functionName: "enabled", args: [6n] }),
  client.readContract({ address: REGISTRY, abi: ammoraLaunchConfigRegistryV4Abi, functionName: "configHash", args: [6n] }),
]);
out.registry = {
  nextConfigId: nextConfigId.toString(),
  configCount: (nextConfigId - 1n).toString(),
  config6: {
    enabled: enabled6,
    configHash: hash6,
    hashMatchesBlocked: hash6.toLowerCase() === BLOCKED_HASH.toLowerCase(),
  },
};
console.log(`Registry nextConfigId=${nextConfigId} (configs: ${nextConfigId - 1n}); Config #6 enabled=${enabled6}, hash matches blocked=${out.registry.config6.hashMatchesBlocked}`);

// 3. V4 curve state of the affected curve (Config #6's curve).
try {
  const v4 = new AmmoraV4LaunchCurveClient(client, AFFECTED_CURVE, { launchFactory: FACTORY, feePolicy: FEE_POLICY });
  const state = await v4.getState();
  const block2 = await client.getBlockNumber();
  out.affectedCurve = {
    curve: AFFECTED_CURVE,
    configId: state.configId.toString(),
    baseToken: state.baseToken,
    quoteToken: state.quoteToken,
    creator: state.creator,
    status: state.status,
    sqrtPrice: state.sqrtPrice.toString(),
    baseReserve: state.baseReserve.toString(),
    quoteReserve: state.quoteReserve.toString(),
    migrationQuoteThreshold: state.migrationQuoteThreshold.toString(),
    canonicalPool: state.canonicalPool,
    blockNumber: block2.toString(),
  };
  console.log(`Affected curve: configId=${state.configId} status=${state.status} quoteReserve=${state.quoteReserve} baseReserve=${state.baseReserve} canonicalPool=${state.canonicalPool} (block ${block2})`);
} catch (err) {
  out.affectedCurve = { curve: AFFECTED_CURVE, error: err instanceof Error ? err.message : String(err) };
  console.log(`Affected curve read FAILED: ${out.affectedCurve.error}`);
}

// 4. Bounded discovery: last 2,000 blocks of factory logs.
const from = head - 1999n;
let logCount = 0;
const launches = [];
const logs = await client.getLogs({ address: FACTORY, fromBlock: from, toBlock: head });
logCount = logs.length;
for (const log of logs) {
  try {
    const decoded = decodeEventLog({ abi: ammoraLaunchFactoryV4Abi, data: log.data, topics: log.topics });
    if (decoded.eventName !== "LaunchCreated") continue;
    const a = decoded.args;
    launches.push({
      token: a.token,
      curve: a.curve,
      creator: a.creator,
      configId: Number(a.configId),
      blockNumber: log.blockNumber.toString(),
      txHash: log.transactionHash,
    });
  } catch { /* non-LaunchCreated factory logs are skipped */ }
}
out.discovery = {
  fromBlock: from.toString(),
  toBlock: head.toString(),
  scannedBlocks: "2000",
  factoryLogs: logCount,
  launchCreatedCount: launches.length,
  launches,
};
console.log(`Discovery ${from}–${head}: ${logCount} factory logs, ${launches.length} LaunchCreated`);
for (const l of launches) console.log(`  - token ${l.token} curve ${l.curve} creator ${l.creator} configId ${l.configId} block ${l.blockNumber}`);

console.log(JSON.stringify(out, null, 2));
