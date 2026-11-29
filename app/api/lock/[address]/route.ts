import { NextResponse } from "next/server";
import { readTokenLock } from "@/lib/sdk-adapters";
import { encodeFunctionData } from "viem";
import { ammoraTokenLockAbi } from "@ammora-protocol/sdk";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// GET /api/lock/<address> — live TokenLock read from the real deployment.
// POST { maximumAmount? } — unsigned claim(maximumAmount) transaction for
// the recipient wallet to review + sign. Nothing is sent here.
export async function GET(_req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return NextResponse.json({ ok: false, error: "That is not a valid contract address." }, { status: 400 });
  }
  try {
    const lock = await readTokenLock(address as Address);
    return NextResponse.json({ ok: true, mode: "giwa", lock });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not read the lock: ${err instanceof Error ? err.message : "RPC error"}. Check the address — it must be a TokenLock contract from the GIWA Sepolia TokenLock factory.`,
    }, { status: 502 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return NextResponse.json({ ok: false, error: "That is not a valid contract address." }, { status: 400 });
  }
  let maximumAmount: bigint | null = null;
  try {
    const body = await req.json();
    if (body.maximumAmount) maximumAmount = BigInt(String(body.maximumAmount));
  } catch { /* default below: exactly the live claimable amount */ }
  try {
    const lock = await readTokenLock(address as Address);
    if (BigInt(lock.claimable) <= 0n) {
      return NextResponse.json({ ok: false, code: "NOTHING_CLAIMABLE", error: "Nothing is claimable from this lock right now.", lock }, { status: 409 });
    }
    if (maximumAmount === null) maximumAmount = BigInt(lock.claimable);
    const data = encodeFunctionData({
      abi: ammoraTokenLockAbi,
      functionName: "claim",
      args: [maximumAmount],
    });
    return NextResponse.json({
      ok: true,
      mode: "giwa",
      claimableRaw: lock.claimable,
      tx: { to: address as Address, data, value: "0" },
      note: "Unsigned transaction — the recipient wallet reviews and signs it.",
    });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not plan the claim: ${err instanceof Error ? err.message : "RPC error"}.`,
    }, { status: 502 });
  }
}
