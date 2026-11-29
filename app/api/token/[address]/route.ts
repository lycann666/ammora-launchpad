import { NextResponse } from "next/server";
import { curveForToken, readCurveState, readMigrationProgress, readTokenMeta } from "@/lib/sdk-adapters";
import { wethFromRaw, type LiveToken } from "@/lib/live";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// GET /api/token/<address> — direct-address live read: ERC20 metadata +
// factory curve lookup + V4 curve state. This is how a token opened by
// pasted address is resolved; a token with no factory curve is reported
// honestly as "not a launch from this factory".
export async function GET(_req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return NextResponse.json({ ok: false, error: "That is not a valid contract address." }, { status: 400 });
  }
  try {
    const token = address as Address;
    const [meta, curve] = await Promise.all([readTokenMeta(token), curveForToken(token)]);
    if (curve === "0x0000000000000000000000000000000000000000") {
      return NextResponse.json({
        ok: false,
        code: "NOT_A_FACTORY_LAUNCH",
        error: `Token ${address} has no curve in the Ammora launch factory on GIWA Sepolia. It may be an ordinary ERC-20, or a launch from a different factory.`,
        meta,
      }, { status: 404 });
    }
    const [state, progress] = await Promise.all([readCurveState(curve), readMigrationProgress(curve)]);
    const targetWeth = Number(state.migrationQuoteThreshold) / 1e18;
    const live: LiveToken = {
      chainId: 91342,
      address,
      curve,
      name: meta.name,
      symbol: meta.symbol,
      decimals: meta.decimals,
      totalSupplyRaw: meta.totalSupplyRaw,
      description: "",
      creator: state.creator,
      configId: Number(state.configId),
      configHash: "",
      status: state.status,
      statusLabel: state.statusLabel,
      quoteReserveRaw: state.quoteReserve,
      quoteReserveWeth: wethFromRaw(state.quoteReserve),
      targetWeth,
      targetRaw: state.migrationQuoteThreshold,
      baseReserveRaw: state.baseReserve,
      canonicalPool: state.canonicalPool,
      blockNumber: state.blockNumber,
      createdBlock: "",
      createdTx: "",
    };
    return NextResponse.json({ ok: true, mode: "giwa", token: live, state, progress });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not read token ${address}: ${err instanceof Error ? err.message : "RPC error"}. Check the address and retry.`,
    }, { status: 502 });
  }
}
