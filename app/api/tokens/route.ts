import { NextResponse } from "next/server";
import { discoverLaunches, getPublicClient, readCurveState, DEPLOYMENT_START_BLOCK } from "@/lib/sdk-adapters";
import { livePhase, wethFromRaw, type LiveToken } from "@/lib/live";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// Live discovery feed: bounded eth_getLogs scan of the launch factory.
// ?window=<blocks> (default 10000, max 50000, counted back from head).
// ?q= filters name/symbol/address. Never returns invented tokens.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").toLowerCase();
  const phase = url.searchParams.get("phase") || "all";
  const windowRaw = Number(url.searchParams.get("window") || "10000");
  const windowBlocks = Math.min(50000, Math.max(1000, Number.isFinite(windowRaw) ? windowRaw : 10000));
  try {
    const client = getPublicClient();
    const head = await client.getBlockNumber();
    const from = head - BigInt(windowBlocks) + 1n;
    const scan = await discoverLaunches(from, head);
    let tokens: LiveToken[] = [];
    for (const l of scan.launches) {
      let quoteReserveRaw = "0";
      let targetRaw = "6500000000000000000";
      let status = 0;
      let statusLabel: LiveToken["statusLabel"] = "Unknown";
      let baseReserveRaw = "0";
      let canonicalPool = "0x0000000000000000000000000000000000000000";
      try {
        const state = await readCurveState(l.curve as Address);
        quoteReserveRaw = state.quoteReserve;
        targetRaw = state.migrationQuoteThreshold;
        status = state.status;
        statusLabel = state.statusLabel;
        baseReserveRaw = state.baseReserve;
        canonicalPool = state.canonicalPool;
      } catch {
        // Curve read failed — keep the launch row with its event facts and
        // mark the curve state unavailable; never invent reserves.
        statusLabel = "Unknown";
      }
      const targetWeth = Number(targetRaw) / 1e18;
      tokens.push({
        chainId: 91342,
        address: l.token,
        curve: l.curve,
        name: l.name || "Unnamed token",
        symbol: l.symbol || "???",
        decimals: 9,
        totalSupplyRaw: "",
        description: l.description,
        creator: l.creator,
        configId: l.configId,
        configHash: l.configHash,
        status,
        statusLabel,
        quoteReserveRaw,
        quoteReserveWeth: wethFromRaw(quoteReserveRaw),
        targetWeth,
        targetRaw,
        baseReserveRaw,
        canonicalPool,
        blockNumber: scan.blockNumber,
        createdBlock: l.blockNumber,
        createdTx: l.txHash,
      });
    }
    if (phase !== "all") {
      tokens = tokens.filter((t) => livePhase(t) === phase || (phase === "near" && livePhase(t) === "target-reached"));
    }
    if (q) {
      tokens = tokens.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.symbol.toLowerCase().includes(q) ||
          t.address.toLowerCase().includes(q) ||
          t.curve.toLowerCase().includes(q),
      );
    }
    return NextResponse.json({
      mode: "giwa",
      scan: {
        fromBlock: scan.fromBlock,
        toBlock: scan.toBlock,
        scannedBlocks: scan.scannedBlocks,
        logCount: scan.logCount,
        launchCreatedCount: scan.launchCreatedCount,
        headBlock: scan.blockNumber,
        checkedAt: scan.checkedAt,
        deploymentStartBlock: DEPLOYMENT_START_BLOCK.toString(),
      },
      count: tokens.length,
      tokens,
    });
  } catch (err) {
    return NextResponse.json(
      {
        mode: "giwa",
        ok: false,
        error: `Live discovery failed: ${err instanceof Error ? err.message : "RPC error"}. No launches are shown because the scan did not complete — this is not an empty chain.`,
      },
      { status: 502 },
    );
  }
}
