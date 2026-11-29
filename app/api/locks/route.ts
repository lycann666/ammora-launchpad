import { NextResponse } from "next/server";
import { discoverTokenLocks, getPublicClient, TOKEN_LOCK_FACTORY } from "@/lib/sdk-adapters";

export const dynamic = "force-dynamic";

// GET /api/locks?window=<blocks> — bounded TokenLockCreated scan.
// Vesting reads use the real TokenLock deployment; an empty result is
// reported honestly as "no locks in the scanned range".
export async function GET(req: Request) {
  const url = new URL(req.url);
  const windowRaw = Number(url.searchParams.get("window") || "10000");
  const windowBlocks = Math.min(50000, Math.max(1000, Number.isFinite(windowRaw) ? windowRaw : 10000));
  try {
    const client = getPublicClient();
    const head = await client.getBlockNumber();
    const from = head - BigInt(windowBlocks) + 1n;
    const result = await discoverTokenLocks(from, head);
    return NextResponse.json({ ok: true, mode: "giwa", factory: TOKEN_LOCK_FACTORY, ...result });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Lock scan failed: ${err instanceof Error ? err.message : "RPC error"}.`,
    }, { status: 502 });
  }
}
