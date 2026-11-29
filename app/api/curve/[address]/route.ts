import { NextResponse } from "next/server";
import { readCurveState, readMigrationProgress } from "@/lib/sdk-adapters";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// Live V4 curve read from GIWA Sepolia. Errors are reported, never masked
// with invented state.
export async function GET(_req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return NextResponse.json({ ok: false, error: "That is not a valid contract address." }, { status: 400 });
  }
  try {
    const [state, progress] = await Promise.all([
      readCurveState(address as Address),
      readMigrationProgress(address as Address),
    ]);
    return NextResponse.json({ ok: true, mode: "giwa", state, progress });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not read the curve: ${err instanceof Error ? err.message : "RPC error"}. Check the address and the GIWA Sepolia RPC, then retry.`,
    }, { status: 502 });
  }
}
