import { NextResponse } from "next/server";
import { getPublicClient, v4CurveClient } from "@/lib/sdk-adapters";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// POST /api/curve/<curve>/claim-fees { caller }
// Returns the live claimable partner pool-creation fee for the caller plus
// the unsigned claim transaction. A zero claimable is reported honestly;
// the wallet signs the claim. Nothing is sent here.
export async function POST(req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return NextResponse.json({ ok: false, error: "That is not a valid contract address." }, { status: 400 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Request body must be JSON." }, { status: 400 });
  }
  const caller = String(body.caller || "");
  if (!/^0x[0-9a-fA-F]{40}$/.test(caller)) {
    return NextResponse.json({ ok: false, error: "caller must be a valid wallet address." }, { status: 400 });
  }
  try {
    const client = getPublicClient();
    const v4 = v4CurveClient(client, address as Address);
    const result = await v4.planClaimPartnerPoolCreationFee({ caller: caller as Address });
    const tx = result.transaction as { to: Address; data: `0x${string}`; value?: bigint };
    return NextResponse.json({
      ok: true,
      mode: "giwa",
      kind: "partner",
      claimableRaw: (result as { claimable: bigint }).claimable.toString(),
      tx: { to: tx.to, data: tx.data, value: (tx.value ?? 0n).toString() },
    });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not check the partner fee claim: ${err instanceof Error ? err.message : "RPC error"}. The caller may not be entitled, or the curve may not have graduated.`,
    }, { status: 502 });
  }
}
