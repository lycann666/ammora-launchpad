import { NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/server-store";
import { readRegistryConfig } from "@/lib/sdk-adapters";
import { BLOCKED_CONFIG, CHAIN_ID } from "@/lib/config";
import { isBlockedConfig } from "@/lib/config";

export const dynamic = "force-dynamic";

export interface RecordedConfig { configId: number; configHash: string; recordedAt: string; recordedBy?: string }

// GET — the operator-recorded Standard Config (if any).
export async function GET() {
  const recorded = readStore<RecordedConfig | null>("operator-config", null);
  return NextResponse.json({ ok: true, recorded });
}

// POST { configId, configHash } — record a Config the operator registered
// on-chain. The Config is re-read live first: a blocked Config, a hash
// mismatch, or a non-Standard threshold is refused.
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Request body must be JSON." }, { status: 400 });
  }
  const configId = Number(body.configId);
  const configHash = String(body.configHash || "");
  if (!Number.isFinite(configId) || configId <= 0 || !/^0x[0-9a-fA-F]{64}$/.test(configHash)) {
    return NextResponse.json({ ok: false, error: "configId and a 32-byte configHash are required." }, { status: 400 });
  }
  if (isBlockedConfig(CHAIN_ID, BLOCKED_CONFIG.registry, configId, configHash)) {
    return NextResponse.json({ ok: false, error: "Config #6 is blocked and can never be recorded as the Standard profile." }, { status: 409 });
  }
  try {
    const live = await readRegistryConfig(configId);
    if (live.configHash.toLowerCase() !== configHash.toLowerCase()) {
      return NextResponse.json({ ok: false, error: `Config #${configId} on-chain has hash ${live.configHash}, not ${configHash}.` }, { status: 409 });
    }
    if (live.migrationQuoteThresholdRaw !== "6500000000000000000") {
      return NextResponse.json({ ok: false, error: `Config #${configId} targets ${live.migrationQuoteThresholdRaw} raw quote units, not the Standard 6.5 WETH target (6500000000000000000). It cannot be recorded as Standard.` }, { status: 409 });
    }
    const recorded: RecordedConfig = { configId, configHash: live.configHash, recordedAt: new Date().toISOString() };
    writeStore("operator-config", recorded);
    return NextResponse.json({ ok: true, recorded });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not verify Config #${configId} on the live Registry: ${err instanceof Error ? err.message : "RPC error"}.`,
    }, { status: 502 });
  }
}
