import { NextResponse } from "next/server";
import { STANDARD_PROFILE_ID, STANDARD_TARGET_HUMAN, STANDARD_TARGET_RAW, STANDARD_TARGET_SYMBOL, BLOCKED_CONFIG } from "@/lib/config";
import { qualifiesAsStandard, standardPolicyProposal, reconcileCurveBudget } from "@/lib/graduation";

export const dynamic = "force-dynamic";

// The operator-published launch policy: Standard 6.5 WETH proposal + the
// blocked Config #6 identity. Registration still needs operator review + signature.
export async function GET() {
  const proposal = standardPolicyProposal();
  const reconciliation = reconcileCurveBudget(proposal);
  return NextResponse.json({
    defaultProfile: {
      id: STANDARD_PROFILE_ID,
      label: `Standard target — ${STANDARD_TARGET_HUMAN} ${STANDARD_TARGET_SYMBOL}`,
      quoteSymbol: STANDARD_TARGET_SYMBOL,
      quoteDecimals: 18,
      targetHuman: STANDARD_TARGET_HUMAN,
      migrationQuoteThresholdRaw: STANDARD_TARGET_RAW.toString(),
      metric: "net quote reserve on the curve",
      registeredConfigId: null,
      status: "proposal",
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
    },
    qualifiesAsStandard,
    note: "No Config matching the Standard profile is registered yet. Live Create stays unavailable until the operator reviews and signs a reconciled Config registration; DEMO creation remains usable.",
  });
}
