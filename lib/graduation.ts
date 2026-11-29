// Graduation policy: Standard 6.5 WETH target, full curve + migration budget
// reconciliation, and the Config #6 quarantine. All arithmetic in bigint raw
// units. See docs/graduation-policy-coverage.json for the full evidence log.

import { STANDARD_TARGET_RAW, isBlockedConfig } from "./config";

export type PolicyCheck =
  | { ok: true }
  | { ok: false; reason: string; code: string };

export interface CurveBudget {
  totalSupplyRaw: bigint;
  saleAllocationRaw: bigint; // base tokens sold on the curve (worst case)
  migrationBaseRequiredRaw: bigint; // base needed for the destination pool
  lockedBaseTotalRaw: bigint; // base locked in vesting / LP locks
  quoteCapacityRaw: bigint; // max net quote the curve can collect
  migrationQuoteRequiredRaw: bigint; // gross quote the destination pool needs
  migrationFeeRaw: bigint; // quote fee taken at migration
}

/**
 * Required invariants (exact raw integers):
 *   totalSupply >= worstCaseCurveBaseSold + grossMigrationBaseRequired + lockedBaseTotal
 *   quoteReserveAfterSurplusAndMigrationFees >= grossMigrationQuoteRequired
 *   at migration: baseReserve >= grossMigrationBaseRequired + lockedBaseTotal
 * When migrationBaseThreshold is zero, grossMigrationBaseRequired is the derived
 * destination amount, never zero.
 */
export function reconcileCurveBudget(b: CurveBudget): PolicyCheck {
  const baseNeeded =
    b.saleAllocationRaw + b.migrationBaseRequiredRaw + b.lockedBaseTotalRaw;
  if (b.totalSupplyRaw < baseNeeded) {
    return {
      ok: false,
      code: "INSUFFICIENT_BASE_SUPPLY",
      reason: `Total supply is smaller than the curve sale allocation plus the base the graduation pool needs plus locked allocations. Supply must be at least ${baseNeeded.toString()} raw units for this policy.`,
    };
  }
  if (b.migrationBaseRequiredRaw <= 0n) {
    return {
      ok: false,
      code: "ZERO_MIGRATION_BASE",
      reason:
        "The destination pool needs a derived base amount even when the migration threshold is zero. A zero migration-base requirement is not a valid policy.",
    };
  }
  const netQuote = b.quoteCapacityRaw - b.migrationFeeRaw;
  if (netQuote < b.migrationQuoteRequiredRaw) {
    return {
      ok: false,
      code: "INSUFFICIENT_QUOTE_CAPACITY",
      reason: `The curve cannot collect enough quote to fund the graduation pool after migration fees. Net quote capacity is ${netQuote.toString()} raw units; the pool needs ${b.migrationQuoteRequiredRaw.toString()}.`,
    };
  }
  if (b.quoteCapacityRaw < STANDARD_TARGET_RAW) {
    return {
      ok: false,
      code: "BELOW_STANDARD_TARGET",
      reason: `The curve quote capacity is below the Standard 6.5 WETH target (${STANDARD_TARGET_RAW.toString()} raw units). A threshold-only change cannot repair this; the curve and supply must be rebuilt.`,
    };
  }
  return { ok: true };
}

export interface ConfigIdentity {
  chainId: number;
  registry: string;
  configId: number;
  configHash: string;
  quoteSymbol: string;
  quoteDecimals: number;
  migrationQuoteThresholdRaw: bigint;
}

/** A Config qualifies as the recommended Standard profile only on an exact match. */
export function qualifiesAsStandard(c: ConfigIdentity): PolicyCheck {
  if (isBlockedConfig(c.chainId, c.registry, c.configId, c.configHash)) {
    return {
      ok: false,
      code: "BLOCKED_CONFIG_6",
      reason:
        "Config #6 on this registry is blocked for new launches. It reached its 0.05 WETH target but cannot graduate: the curve is missing the base inventory its graduation pool needs. Choose or register a different, fully reconciled policy.",
    };
  }
  if (c.quoteSymbol !== "WETH" || c.quoteDecimals !== 18) {
    return {
      ok: false,
      code: "QUOTE_MISMATCH",
      reason: `The Standard profile needs an 18-decimal WETH quote asset. This Config uses ${c.quoteSymbol} with ${c.quoteDecimals} decimals.`,
    };
  }
  if (c.migrationQuoteThresholdRaw !== STANDARD_TARGET_RAW) {
    return {
      ok: false,
      code: "TARGET_MISMATCH",
      reason: `This Config targets ${c.migrationQuoteThresholdRaw.toString()} raw quote units, not the Standard 6.5 WETH target (${STANDARD_TARGET_RAW.toString()} raw units). It cannot be relabeled as Standard.`,
    };
  }
  return { ok: true };
}

/** Example policy proposal for the Standard 6.5 WETH target (DEMO + operator review).
 *  Supply 1,000,000,000 base (9 decimals). Sale 800,000,000; migration reserve
 *  150,000,000; locked 50,000,000. Curve capacity is sized so the full sale
 *  collects >= 6.5 WETH net of a 0.1 WETH migration fee. This is a proposal —
 *  registration still needs the operator's wallet review and signature. */
export function standardPolicyProposal(): CurveBudget & {
  totalSupplyHuman: string;
  decimals: number;
} {
  const DEC = 9;
  const unit = 10n ** BigInt(DEC);
  const weth = 10n ** 18n;
  return {
    totalSupplyRaw: 1_000_000_000n * unit,
    saleAllocationRaw: 800_000_000n * unit,
    migrationBaseRequiredRaw: 150_000_000n * unit,
    lockedBaseTotalRaw: 50_000_000n * unit,
    quoteCapacityRaw: 7n * weth, // curve can collect up to 7 WETH gross
    migrationQuoteRequiredRaw: 6_400_000_000_000_000_000n, // 6.4 WETH into the pool
    migrationFeeRaw: 100_000_000_000_000_000n, // 0.1 WETH migration fee
    totalSupplyHuman: "1,000,000,000",
    decimals: DEC,
  };
}
