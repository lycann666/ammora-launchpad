import { NextResponse } from "next/server";
import { planGraduate, readMigrationProgress } from "@/lib/sdk-adapters";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// POST /api/curve/<address>/graduate — plan the migration transaction.
// Refuses when the curve is not ready; returns the unsigned transaction
// for the wallet to review + sign. Nothing is sent here.
export async function POST(_req: Request, { params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    return NextResponse.json({ ok: false, error: "That is not a valid contract address." }, { status: 400 });
  }
  try {
    const progress = await readMigrationProgress(address as Address);
    if (!progress.ready) {
      return NextResponse.json({
        ok: false,
        code: "NOT_READY",
        error: `This curve is not ready to migrate yet: ${progress.progressPct.toFixed(1)}% of target, ${progress.remaining} raw quote units remaining.`,
        progress,
      }, { status: 409 });
    }
    const planned = await planGraduate(address as Address);
    return NextResponse.json({ ok: true, mode: "giwa", planned, progress });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not plan graduation: ${err instanceof Error ? err.message : "RPC error"}.`,
    }, { status: 502 });
  }
}
