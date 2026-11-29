import { NextResponse } from "next/server";
import { quoteCurveExactInput } from "@/lib/sdk-adapters";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// GET /api/curve/<address>/quote?amountIn=<raw>&baseForQuote=true|false
// Live exact-input quote from the V4 curve. Read-only.
export async function GET(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return NextResponse.json({ ok: false, error: "That is not a valid contract address." }, { status: 400 });
  }
  const url = new URL(req.url);
  const amountInRaw = url.searchParams.get("amountIn") || "";
  const baseForQuote = url.searchParams.get("baseForQuote") !== "false";
  let amountIn: bigint;
  try {
    amountIn = BigInt(amountInRaw);
  } catch {
    return NextResponse.json({ ok: false, error: "amountIn must be a raw integer amount." }, { status: 400 });
  }
  if (amountIn <= 0n) {
    return NextResponse.json({ ok: false, error: "amountIn must be greater than zero." }, { status: 400 });
  }
  try {
    const quote = await quoteCurveExactInput(address as Address, amountIn, baseForQuote);
    return NextResponse.json({ ok: true, mode: "giwa", quote });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not quote the curve: ${err instanceof Error ? err.message : "RPC error"}.`,
    }, { status: 502 });
  }
}
