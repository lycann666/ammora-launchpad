import { NextResponse } from "next/server";
import { getPublicClient, readTokenBalance } from "@/lib/sdk-adapters";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// GET /api/balance?address=0x…&token=0x… (optional)
// Live ETH balance + optional ERC20 balance for the connected wallet.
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
  try {
    const client = getPublicClient();
    const eth = await client.getBalance({ address: address as Address });
    const out: Record<string, string> = { ethRaw: eth.toString() };
    if (token) out.tokenRaw = await readTokenBalance(token as Address, address as Address);
    return NextResponse.json({ ok: true, mode: "giwa", ...out });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Balance read failed: ${err instanceof Error ? err.message : "RPC error"}.`,
    }, { status: 502 });
  }
}
