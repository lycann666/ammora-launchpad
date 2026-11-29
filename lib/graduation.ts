// Graduation policy: Standard 6.5 WETH target, full curve + migration budget
// reconciliation, and the Config #6 quarantine. All arithmetic in bigint raw
// units. See docs/graduation-policy-coverage.json for the full evidence log.
//
// The budget check below used to pass while the SDK segment check failed:
// reconcileCurveBudget() only saw the planned budgets, never the segment
// math, so a threshold-only change to a 0.05 WETH curve reconciled on paper
// and threw in assertAmmoraV4Config. reconcileSegmentBudget() closes that
// gap — it measures the actual segments with the same math the SDK uses
// (maxBaseOutput / maxQuoteInput / concentratedAmountsForLiquidity, all
// re-exported by @ammora-protocol/sdk 0.3.9 from @ammora-protocol/math
// 0.3.0) and re-checks every safety-doc invariant against the MEASURED
// worst-case sale and the DERIVED destination amounts. reconcileCurveBudget
// accepts the segment input as an optional second argument and runs it, so
// a config that passes the budget check must also pass the SDK check.

import {
  concentratedAmountsForLiquidity,
  maxBaseOutput,
  maxQuoteInput,
} from "@ammora-protocol/sdk";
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
export function reconcileCurveBudget(b: CurveBudget, segments?: SegmentBudgetInput): PolicyCheck {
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
  // Segment level: the planned budgets above say nothing about whether the
  // actual segments can sell/collect those amounts. Measure them, so this
  // check and the SDK's assertAmmoraV4Config can no longer disagree.
  if (segments !== undefined) {
    return reconcileSegmentBudget(segments);
  }
  return { ok: true };
}

/**
 * Segment-level input: the exact curve segments + migration fields of the
 * config under review, plus the budget it claims to satisfy. Structural
 * shape only — any segment list with these fields can be measured.
 */
export interface CurveSegmentInput {
  lowerSqrtPrice: bigint;
  upperSqrtPrice: bigint;
  liquidity: bigint;
}

export interface SegmentBudgetInput {
  segments: CurveSegmentInput[];
  startSqrtPrice: bigint;
  totalSupplyRaw: bigint;
  saleAllocationRaw: bigint;
  migrationBaseRequiredRaw: bigint; // planned destination base (migration reserve)
  lockedBaseTotalRaw: bigint; // budget locked allocation (not vesting escrow)
  lockedBaseVestingTotalRaw: bigint; // lockedBaseVesting escrow (SDK supply clause)
  quoteCapacityRaw: bigint; // planned curve quote capacity
  migrationQuoteRequiredRaw: bigint; // planned destination quote
  migrationQuoteThresholdRaw: bigint;
  migrationBaseThresholdRaw: bigint;
  migrationQuoteFeeBps: number;
  postMigrationSqrtMinPrice: bigint;
  postMigrationSqrtMaxPrice: bigint;
  postMigrationLiquidity: bigint;
  migrationMode: number; // 0 = Concentrated (only mode measured here)
}

export interface SegmentBudgetMeasurement {
  maxBaseOutputRaw: bigint; // worst-case base the curve can sell
  maxQuoteInputRaw: bigint; // quote the curve can absorb in full
  migrationSqrtPriceRaw: bigint; // last segment's upper sqrt price
  grossMigrationBaseRaw: bigint; // derived destination base (never zero)
  grossMigrationQuoteRaw: bigint; // derived destination quote
  quoteAfterMigrationFeeRaw: bigint; // collected quote net of migrationQuoteFeeBps
}

/**
 * Measure a config's segments with the math package. Mirrors the SDK's
 * assertAmmoraV4Config segment math exactly (same functions, same
 * rounding: maxBaseOutput floors, maxQuoteInput ceils,
 * concentratedAmountsForLiquidity rounds up).
 */
export function measureSegmentBudget(input: SegmentBudgetInput): SegmentBudgetMeasurement {
  const maxBaseOutputRaw = maxBaseOutput(input.segments, input.startSqrtPrice);
  const maxQuoteInputRaw = maxQuoteInput(input.segments, input.startSqrtPrice);
  const migrationSqrtPriceRaw = input.segments[input.segments.length - 1].upperSqrtPrice;
  const amounts = concentratedAmountsForLiquidity(
    {
      sqrtPriceX64: migrationSqrtPriceRaw,
      sqrtMinPriceX64: input.postMigrationSqrtMinPrice,
      sqrtMaxPriceX64: input.postMigrationSqrtMaxPrice,
    },
    input.postMigrationLiquidity,
    true,
  );
  const collectedQuote =
    input.migrationQuoteThresholdRaw !== 0n ? input.migrationQuoteThresholdRaw : maxQuoteInputRaw;
  const quoteAfterMigrationFeeRaw =
    collectedQuote - (collectedQuote * BigInt(input.migrationQuoteFeeBps)) / 10000n;
  return {
    maxBaseOutputRaw,
    maxQuoteInputRaw,
    migrationSqrtPriceRaw,
    grossMigrationBaseRaw: amounts.baseAmount,
    grossMigrationQuoteRaw: amounts.quoteAmount,
    quoteAfterMigrationFeeRaw,
  };
}

/**
 * Segment-level reconciliation. Every clause mirrors either a clause of
 * the SDK's assertAmmoraV4Config (so the two checks agree) or a required
 * safety-doc invariant evaluated on MEASURED (not planned) amounts:
 *   totalSupply >= worstCaseCurveBaseSold + grossMigrationBaseRequired + lockedBaseTotal
 *   quoteReserveAfterSurplusAndMigrationFees >= grossMigrationQuoteRequired
 *   at migration: baseReserve >= grossMigrationBaseRequired + lockedBaseTotal
 * For migrationBaseThreshold = 0, grossMigrationBaseRequired is the derived
 * destination amount, never zero.
 */
export function reconcileSegmentBudget(input: SegmentBudgetInput): PolicyCheck {
  if (input.segments.length === 0) {
    return { ok: false, code: "NO_SEGMENTS", reason: "The config has no curve segments to measure." };
  }
  if (input.migrationMode !== 0) {
    return {
      ok: false,
      code: "UNSUPPORTED_MIGRATION_MODE",
      reason: `Segment-level reconciliation measures Concentrated migration (mode 0) only; mode ${input.migrationMode} has no verified sizing path here.`,
    };
  }
  const first = input.segments[0];
  const last = input.segments[input.segments.length - 1];
  if (input.startSqrtPrice < first.lowerSqrtPrice || input.startSqrtPrice >= last.upperSqrtPrice) {
    return {
      ok: false,
      code: "START_OUTSIDE_CURVE",
      reason: `startSqrtPrice ${input.startSqrtPrice.toString()} is outside the authored curve [${first.lowerSqrtPrice.toString()}, ${last.upperSqrtPrice.toString()}).`,
    };
  }
  const m = measureSegmentBudget(input);
  // SDK clause 1, supply side: worst-case sold + threshold + vesting <= supply.
  if (m.maxBaseOutputRaw > input.saleAllocationRaw) {
    return {
      ok: false,
      code: "CURVE_OVERSOLD",
      reason: `The curve can sell ${m.maxBaseOutputRaw.toString()} raw base units in the worst case, more than the sale allocation ${input.saleAllocationRaw.toString()}. A pure liquidity rescale breaks the supply side; re-derive the segment.`,
    };
  }
  if (
    m.maxBaseOutputRaw + input.migrationBaseThresholdRaw + input.lockedBaseVestingTotalRaw >
    input.totalSupplyRaw
  ) {
    return {
      ok: false,
      code: "INSUFFICIENT_BASE_SUPPLY",
      reason: `Worst-case curve sale ${m.maxBaseOutputRaw.toString()} plus migration base threshold ${input.migrationBaseThresholdRaw.toString()} plus locked-base vesting ${input.lockedBaseVestingTotalRaw.toString()} exceeds total supply ${input.totalSupplyRaw.toString()}.`,
    };
  }
  // SDK clause 1, quote side: the curve must actually absorb the threshold
  // (and the claimed capacity). This is the check the old Config #6 segment
  // failed: 0.05 WETH capacity against a 6.5 WETH threshold.
  if (m.maxQuoteInputRaw < input.migrationQuoteThresholdRaw) {
    return {
      ok: false,
      code: "INSUFFICIENT_CURVE_QUOTE",
      reason: `The curve can absorb only ${m.maxQuoteInputRaw.toString()} raw quote units, less than migrationQuoteThreshold ${input.migrationQuoteThresholdRaw.toString()}. A threshold-only change cannot repair this; the curve and supply must be rebuilt.`,
    };
  }
  if (m.maxQuoteInputRaw < input.quoteCapacityRaw) {
    return {
      ok: false,
      code: "INSUFFICIENT_CURVE_QUOTE",
      reason: `The curve can absorb only ${m.maxQuoteInputRaw.toString()} raw quote units, less than the budgeted quote capacity ${input.quoteCapacityRaw.toString()}.`,
    };
  }
  // SDK clause 2, concentrated range: the migration range must contain the
  // curve terminal price.
  if (
    input.postMigrationSqrtMinPrice >= m.migrationSqrtPriceRaw ||
    input.postMigrationSqrtMaxPrice <= m.migrationSqrtPriceRaw
  ) {
    return {
      ok: false,
      code: "MIGRATION_RANGE",
      reason: `Concentrated migration range [${input.postMigrationSqrtMinPrice.toString()}, ${input.postMigrationSqrtMaxPrice.toString()}] must contain the curve terminal price ${m.migrationSqrtPriceRaw.toString()}.`,
    };
  }
  // Derived destination amounts (migrationBaseThreshold = 0 => derived, never zero).
  if (m.grossMigrationBaseRaw <= 0n) {
    return {
      ok: false,
      code: "ZERO_MIGRATION_BASE",
      reason:
        "The derived destination base amount is zero. For migrationBaseThreshold = 0 the destination pool needs a derived nonzero base amount.",
    };
  }
  if (input.migrationBaseThresholdRaw !== 0n && input.migrationBaseThresholdRaw !== m.grossMigrationBaseRaw) {
    return {
      ok: false,
      code: "MIGRATION_BASE_MISMATCH",
      reason: `migrationBaseThreshold ${input.migrationBaseThresholdRaw.toString()} does not equal the derived destination base ${m.grossMigrationBaseRaw.toString()}.`,
    };
  }
  // SDK clause 2, quote side: post-fee collected quote must fund the pool.
  if (m.quoteAfterMigrationFeeRaw < m.grossMigrationQuoteRaw) {
    return {
      ok: false,
      code: "INSUFFICIENT_MIGRATION_QUOTE",
      reason: `Quote after migration fees ${m.quoteAfterMigrationFeeRaw.toString()} is less than the destination pool needs ${m.grossMigrationQuoteRaw.toString()}.`,
    };
  }
  // Safety-doc invariants on measured amounts.
  if (input.totalSupplyRaw < m.maxBaseOutputRaw + m.grossMigrationBaseRaw + input.lockedBaseTotalRaw) {
    return {
      ok: false,
      code: "INSUFFICIENT_BASE_SUPPLY",
      reason: `Total supply ${input.totalSupplyRaw.toString()} is smaller than worst-case curve sale ${m.maxBaseOutputRaw.toString()} plus derived migration base ${m.grossMigrationBaseRaw.toString()} plus locked ${input.lockedBaseTotalRaw.toString()}. At migration the base reserve would be short.`,
    };
  }
  if (m.grossMigrationBaseRaw > input.migrationBaseRequiredRaw) {
    return {
      ok: false,
      code: "MIGRATION_BASE_OVER_BUDGET",
      reason: `Derived destination base ${m.grossMigrationBaseRaw.toString()} exceeds the planned migration reserve ${input.migrationBaseRequiredRaw.toString()}.`,
    };
  }
  if (m.grossMigrationQuoteRaw > input.migrationQuoteRequiredRaw) {
    return {
      ok: false,
      code: "MIGRATION_QUOTE_OVER_BUDGET",
      reason: `Derived destination quote ${m.grossMigrationQuoteRaw.toString()} exceeds the planned migration quote ${input.migrationQuoteRequiredRaw.toString()}.`,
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

/** Policy proposal for the Standard 6.5 WETH target (operator review).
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
