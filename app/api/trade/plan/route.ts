import { NextResponse } from "next/server";
import { planSwapExactInput } from "@/lib/sdk-adapters";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// POST { curve, amountIn, baseForQuote, slippageBps, recipient, deadline }
// Returns the unsigned swap transaction + live quote + minimum output +
// any ERC20 approval the swap needs. The wallet signs; nothing is sent here.
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Request body must be JSON." }, { status: 400 });
  }
  const curve = String(body.curve || "");
  const recipient = String(body.recipient || "");
  if (!/^0x[0-9a-fA-F]{40}$/.test(curve) || !/^0x[0-9a-fA-F]{40}$/.test(recipient)) {
    return NextResponse.json({ ok: false, error: "curve and recipient must be valid addresses." }, { status: 400 });
  }
  let amountIn: bigint;
  try {
    amountIn = BigInt(String(body.amountIn || ""));
  } catch {
    return NextResponse.json({ ok: false, error: "amountIn must be a raw integer amount." }, { status: 400 });
  }
  if (amountIn <= 0n) {
    return NextResponse.json({ ok: false, error: "amountIn must be greater than zero." }, { status: 400 });
  }
  const slippageBps = Math.round(Number(body.slippageBps ?? 100));
  if (!Number.isFinite(slippageBps) || slippageBps < 1 || slippageBps > 5000) {
    return NextResponse.json({ ok: false, error: "slippageBps must be between 1 and 5000." }, { status: 400 });
  }
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 1800);
  try {
    const planned = await planSwapExactInput({
      curve: curve as Address,
      amountIn,
      baseForQuote: body.baseForQuote !== false,
      slippageBps,
      recipient: recipient as Address,
      deadline,
    });
    return NextResponse.json({ ok: true, mode: "giwa", planned, deadline: deadline.toString() });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not plan the swap: ${err instanceof Error ? err.message : "RPC error"}. No transaction was built.`,
    }, { status: 502 });
  }
}
