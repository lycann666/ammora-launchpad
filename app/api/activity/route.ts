import { NextResponse } from "next/server";
import { discoverWalletActivity, getPublicClient } from "@/lib/sdk-adapters";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// GET /api/activity?address=0x…&window=<blocks>&token=0x… (optional)
// Bounded eth_getLogs scan: LaunchCreated events by this creator + ERC20
// Transfer events for the given token (when supplied). An empty result
// means "no activity in the scanned range", not "no activity ever".
export async function GET(req: Request) {
  const url = new URL(req.url);
  const address = url.searchParams.get("address") || "";
  const token = url.searchParams.get("token") || "";
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return NextResponse.json({ ok: false, error: "address must be a valid wallet address." }, { status: 400 });
  }
  if (token && !/^0x[0-9a-fA-F]{40}$/.test(token)) {
    return NextResponse.json({ ok: false, error: "token must be a valid contract address." }, { status: 400 });
  }
  const windowRaw = Number(url.searchParams.get("window") || "10000");
  const windowBlocks = Math.min(50000, Math.max(1000, Number.isFinite(windowRaw) ? windowRaw : 10000));
  try {
    const client = getPublicClient();
    const head = await client.getBlockNumber();
    const from = head - BigInt(windowBlocks) + 1n;
    const result = await discoverWalletActivity({
      address: address as Address,
      fromBlock: from,
      toBlock: head,
      token: token ? (token as Address) : undefined,
    });
    return NextResponse.json({ ok: true, mode: "giwa", ...result, note: "No activity in the scanned range means exactly that — older activity outside the range is not shown." });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Activity scan failed: ${err instanceof Error ? err.message : "RPC error"}.`,
    }, { status: 502 });
  }
}
