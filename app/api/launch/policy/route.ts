import { NextResponse } from "next/server";
import { STANDARD_PROFILE_ID, STANDARD_TARGET_HUMAN, STANDARD_TARGET_RAW, STANDARD_TARGET_SYMBOL, BLOCKED_CONFIG } from "@/lib/config";
import { qualifiesAsStandard, standardPolicyProposal, reconcileCurveBudget } from "@/lib/graduation";
import { readBlockedConfigStatus, readNextConfigId } from "@/lib/sdk-adapters";
import { readStore } from "@/lib/server-store";

export const dynamic = "force-dynamic";

// The operator-published launch policy: Standard 6.5 WETH proposal + the
// blocked Config #6 identity (read live from the Registry on every call).
// Registration still needs operator review + signature.
export async function GET() {
  const proposal = standardPolicyProposal();
  const reconciliation = reconcileCurveBudget(proposal);
  const recorded = readStore<{ configId: number; configHash: string; recordedAt: string } | null>("operator-config", null);
  let blockedLive = null;
  let nextConfigId: number | null = null;
  try {
    blockedLive = await readBlockedConfigStatus();
  } catch { /* live read failed — the static block still applies */ }
  try {
    nextConfigId = await readNextConfigId();
  } catch { /* leave null */ }
  return NextResponse.json({
    defaultProfile: {
      id: STANDARD_PROFILE_ID,
      label: `Standard target — ${STANDARD_TARGET_HUMAN} ${STANDARD_TARGET_SYMBOL}`,
      quoteSymbol: STANDARD_TARGET_SYMBOL,
      quoteDecimals: 18,
      targetHuman: STANDARD_TARGET_HUMAN,
      migrationQuoteThresholdRaw: STANDARD_TARGET_RAW.toString(),
      metric: "net quote reserve on the curve",
      registeredConfigId: recorded?.configId ?? null,
      registeredConfigHash: recorded?.configHash ?? null,
      status: recorded ? "registered" : "proposal",
    },
    proposal: {
      totalSupplyRaw: proposal.totalSupplyRaw.toString(),
      saleAllocationRaw: proposal.saleAllocationRaw.toString(),
      migrationBaseRequiredRaw: proposal.migrationBaseRequiredRaw.toString(),
      lockedBaseTotalRaw: proposal.lockedBaseTotalRaw.toString(),
      quoteCapacityRaw: proposal.quoteCapacityRaw.toString(),
      migrationQuoteRequiredRaw: proposal.migrationQuoteRequiredRaw.toString(),
      migrationFeeRaw: proposal.migrationFeeRaw.toString(),
      totalSupplyHuman: proposal.totalSupplyHuman,
      decimals: proposal.decimals,
    },
    reconciliation,
    blockedConfig: {
      ...BLOCKED_CONFIG,
      reason: "Config #6 reached its 0.05 WETH target but cannot graduate (missing base inventory for its graduation pool). Blocked for new launches even if enabled.",
      live: blockedLive,
    },
    nextConfigId,
    note: recorded
      ? `Standard profile recorded as Config #${recorded.configId}. Create is available with that Config after it passes the live qualification check.`
      : "No Config matching the Standard profile is registered yet. Live Create stays unavailable until the operator reviews and signs a reconciled Config registration in the Operator workspace (Configs tab).",
  });
}

// POST { configId, configHash } — revalidate a draft's Config against the
// live Registry + the Standard qualification (planner/Create/draft paths
// all call this; a blocked or unqualified Config is refused, never swapped).
export async function POST(req: Request) {
  let body: { configId?: number; configHash?: string };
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
  try {
    const { readRegistryConfig } = await import("@/lib/sdk-adapters");
    const live = await readRegistryConfig(configId);
    if (live.configHash.toLowerCase() !== configHash.toLowerCase()) {
      return NextResponse.json({
        ok: false,
        code: "CONFIG_HASH_MISMATCH",
        reason: `Config #${configId} on-chain has hash ${live.configHash}, not ${configHash}. The draft refers to a different Config — re-check before creating.`,
        live,
      });
    }
    const check = qualifiesAsStandard({
      chainId: 91342,
      registry: BLOCKED_CONFIG.registry,
      configId,
      configHash,
      quoteSymbol: live.quoteToken.toLowerCase() === "0x4200000000000000000000000000000000000006" ? "WETH" : live.quoteToken,
      quoteDecimals: 18,
      migrationQuoteThresholdRaw: BigInt(live.migrationQuoteThresholdRaw),
    });
    return NextResponse.json({ ok: check.ok, code: "code" in check ? check.code : undefined, reason: "reason" in check ? check.reason : undefined, live, qualifiesAsStandard: check.ok });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not revalidate Config #${configId} against the live Registry: ${err instanceof Error ? err.message : "RPC error"}.`,
    }, { status: 502 });
  }
}
