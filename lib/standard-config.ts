// Standard 6.5 WETH Config — the operator-registrable profile.
//
// REDESIGNED 2026-11-29 (see docs/stage2-tx-plan.md §0): the previous segment
// was copied verbatim from blocked Config #6 and could absorb only 0.05 WETH
// of quote while migrationQuoteThreshold demands 6.5 WETH, so
// assertAmmoraV4Config threw and POST /api/operator/config/build returned
// ok:false. A threshold-only change cannot fix that; the curve economics
// below were re-derived from scratch with the verified installed sizing
// path — @ammora-protocol/math buildSingleSegmentCurve (re-exported by
// @ammora-protocol/sdk 0.3.9) — and measured with maxBaseOutput /
// maxQuoteInput / concentratedAmountsForLiquidity (same package).
// NOTE: deriveConfigFromTemplate does NOT exist in SDK 0.3.9; the sizing
// path used here is buildSingleSegmentCurve + concentratedLiquidityForAmounts.
// Partner/leftover recipients are ALWAYS supplied by the operator at
// registration time — never prefilled with another launchpad's address,
// and never with Config #6's owner.
//
// Derivation (exact raw integers, measured — see .tmp/size-standard-curve.mjs):
//   * Sale 800,000,000 tokens (8e17 raw) for a 7 WETH curve capacity (7e18
//     raw) => average price 8.75 quoteRaw/baseRaw (8.75e-9 WETH/token).
//     Keeping Config #6's shape (upper/lower sqrt ratio 2.5, price ratio
//     6.25, avg = sqrt(p0*p1)) gives start raw price 3.5 and terminal raw
//     price 21.875. startSqrtPrice = sqrtPriceX64FromPriceX128(3.5 * 2^128)
//     = 34510698112661885445 (~13.23x the old start, i.e. sqrt(175)x, as
//     the ~175x average-price rise requires).
//   * buildSingleSegmentCurve(start, 8e17, 7e18) => upper 86276745281654713614,
//     liquidity 46014264150215847259560282279749063211. Measured:
//     maxBaseOutput = 800,000,000,000,000,000 exactly (sale allocation),
//     maxQuoteInput = 7,000,000,000,000,000,000 exactly (quote capacity).
//   * Post-migration range: hi = 1.5 x migration sqrt price, lo solved so
//     the destination quote/base ratio is 6.4 WETH / 150,000,000 tokens =
//     128/3; liquidity via concentratedLiquidityForAmounts. Measured:
//     grossBase = 150,000,000,000,000,000 exactly (migration reserve),
//     grossQuote = 6,400,000,000,000,000,000 exactly. Collected 6.5 WETH
//     minus 6.4 WETH into the pool leaves 0.1 WETH surplus (= migration fee
//     budget); base reserve at migration 200,000,000 = 150,000,000 migration
//     + 50,000,000 locked, exactly.
//   * assertAmmoraV4Config passes on these exact constants (both the
//     curve-capacity check and the post-migration reconciliation check).
//
// Budgets (lib/graduation.ts standardPolicyProposal): supply 1,000,000,000
// (9 decimals), sale 800,000,000, migration reserve 150,000,000, locked
// 50,000,000, quote capacity 7 WETH, migration fee 0.1 WETH. All profile
// targets are unchanged from the owner-approved proposal; only the curve
// segment and post-migration economics were redesigned.

import {
  assertAmmoraV4Config,
  buildCreateAmmoraV4Config,
  type AmmoraV4Config,
  type AmmoraV4Segment,
} from "@ammora-protocol/sdk";
import type { Address, Hex } from "viem";
import { BLOCKED_CONFIG, STANDARD_TARGET_RAW } from "./config";
import {
  reconcileCurveBudget,
  standardPolicyProposal,
  type SegmentBudgetInput,
} from "./graduation";

export const STANDARD_WETH: Address = "0x4200000000000000000000000000000000000006";
export const STANDARD_TOTAL_SUPPLY_RAW = 1000000000000000000n; // 1e9 tokens x 10^9
/** Start sqrt price (Q64.64): raw price 3.5 quoteRaw/baseRaw. */
export const STANDARD_START_SQRT_PRICE = 34510698112661885445n;
/** Single-segment upper sqrt price = migration sqrt price (raw price 21.875). */
export const STANDARD_SEGMENT_UPPER_SQRT_PRICE = 86276745281654713614n;
/** Single-segment liquidity from buildSingleSegmentCurve(start, 8e17, 7e18). */
export const STANDARD_SEGMENT_LIQUIDITY = 46014264150215847259560282279749063211n;
export const STANDARD_POST_MIGRATION_SQRT_MIN = 30183166127105871240n;
export const STANDARD_POST_MIGRATION_SQRT_MAX = 129415117922482070421n;
export const STANDARD_POST_MIGRATION_LIQUIDITY = 38824535376744621126300000000000000000n;

/** The single V4 curve segment, re-derived for the 7 WETH / 800M-token sale. */
export function standardSegments(): AmmoraV4Segment[] {
  return [
    {
      lowerSqrtPrice: STANDARD_START_SQRT_PRICE,
      upperSqrtPrice: STANDARD_SEGMENT_UPPER_SQRT_PRICE,
      liquidity: STANDARD_SEGMENT_LIQUIDITY,
    },
  ];
}

export interface StandardConfigInput {
  partnerRecipient: Address;
  leftoverReceiver: Address;
}

/** Full AmmoraV4Config for the Standard 6.5 WETH profile. */
export function standardV4Config(input: StandardConfigInput): AmmoraV4Config {
  return {
    quoteToken: STANDARD_WETH,
    partnerRecipient: input.partnerRecipient,
    poolCreationFee: 0n,
    totalSupply: STANDARD_TOTAL_SUPPLY_RAW,
    tokenDecimals: 9,
    startSqrtPrice: STANDARD_START_SQRT_PRICE,
    cliffFeeBps: 100,
    creatorShareOfNonProtocolBps: 3000,
    feeNumberOfPeriods: 0,
    feePeriodFrequency: 0,
    feeReductionFactorBps: 0,
    feeSchedulerMode: 0,
    rateLimiterEnabled: false,
    rateLimiterFeeIncrementBps: 0,
    rateLimiterDuration: 0,
    rateLimiterReferenceAmount: 0n,
    dynamicFeeEnabled: false,
    maxVolatilityAccumulator: 0,
    variableFeeControl: 0,
    dynamicFeeBinStepBps: 0,
    dynamicFeeFilterPeriod: 0,
    dynamicFeeDecayPeriod: 0,
    dynamicFeeReductionFactorBps: 0,
    dynamicFeeBinStepQ64: 0n,
    collectFeeMode: 0,
    enableFirstSwapWithMinFee: false,
    migrationQuoteThreshold: STANDARD_TARGET_RAW, // exactly 6500000000000000000
    migrationBaseThreshold: 0n,
    leftoverReceiver: input.leftoverReceiver,
    migrationQuoteFeeBps: 0,
    creatorMigrationFeeShareBps: 0,
    postMigrationFeeBps: 100,
    postMigrationCompoundingFeeBps: 0,
    postMigrationCollectFeeMode: 0,
    migrationMode: 0,
    postMigrationSqrtMinPrice: STANDARD_POST_MIGRATION_SQRT_MIN,
    postMigrationSqrtMaxPrice: STANDARD_POST_MIGRATION_SQRT_MAX,
    postMigrationLiquidity: STANDARD_POST_MIGRATION_LIQUIDITY,
    liquidityDistribution: {
      partner: input.partnerRecipient,
      partnerUnlockedBps: 0,
      partnerPermanentLockedBps: 6250,
      creatorPermanentLockedBps: 3750,
      partnerVesting: { allocationBps: 0, bpsPerPeriod: 0, numberOfPeriods: 0, periodFrequency: 0, cliffDuration: 0 },
      creatorVesting: { allocationBps: 0, bpsPerPeriod: 0, numberOfPeriods: 0, periodFrequency: 0, cliffDuration: 0 },
    },
    lockedBaseVesting: {
      cliffUnlockAmount: 0n,
      amountPerPeriod: 0n,
      numberOfPeriods: 0,
      frequency: 0n,
      cliffDuration: 0n,
    },
    postMigrationFeeNumberOfPeriods: 0,
    postMigrationFeePeriodFrequency: 0,
    postMigrationFeeReductionFactorBps: 0,
    postMigrationFeeSchedulerMode: 0,
    activationDelay: 0,
    activationType: 0,
  };
}

export interface StandardConfigBuild {
  ok: boolean;
  error?: string;
  /** Unsigned transaction for the operator wallet to review + sign. */
  to?: Address;
  data?: Hex;
  config?: AmmoraV4Config;
  segments?: AmmoraV4Segment[];
  reconciliation?: ReturnType<typeof reconcileCurveBudget>;
}

/**
 * Validate the Standard proposal and build the unsigned Config-creation
 * transaction. Never signs anything. The caller must be the Config owner
 * (the wallet that sends the transaction becomes the Config owner).
 *
 * Validation is two layers that must now agree: the budget reconciliation
 * (which includes the segment-level measurement against the exact config +
 * segments, so a curve that cannot actually collect the target fails here
 * instead of only at the SDK assert) and then the SDK's own
 * assertAmmoraV4Config as defense in depth.
 */
export function buildStandardConfigTx(input: StandardConfigInput): StandardConfigBuild {
  const proposal = standardPolicyProposal();
  const config = standardV4Config(input);
  const segments = standardSegments();
  const segmentInput: SegmentBudgetInput = {
    segments,
    startSqrtPrice: config.startSqrtPrice,
    totalSupplyRaw: config.totalSupply,
    saleAllocationRaw: proposal.saleAllocationRaw,
    migrationBaseRequiredRaw: proposal.migrationBaseRequiredRaw,
    lockedBaseTotalRaw: proposal.lockedBaseTotalRaw,
    lockedBaseVestingTotalRaw:
      config.lockedBaseVesting.cliffUnlockAmount +
      config.lockedBaseVesting.amountPerPeriod * BigInt(config.lockedBaseVesting.numberOfPeriods),
    quoteCapacityRaw: proposal.quoteCapacityRaw,
    migrationQuoteRequiredRaw: proposal.migrationQuoteRequiredRaw,
    migrationQuoteThresholdRaw: config.migrationQuoteThreshold,
    migrationBaseThresholdRaw: config.migrationBaseThreshold,
    migrationQuoteFeeBps: config.migrationQuoteFeeBps,
    postMigrationSqrtMinPrice: config.postMigrationSqrtMinPrice,
    postMigrationSqrtMaxPrice: config.postMigrationSqrtMaxPrice,
    postMigrationLiquidity: config.postMigrationLiquidity,
    migrationMode: config.migrationMode,
  };
  const reconciliation = reconcileCurveBudget(proposal, segmentInput);
  if (!reconciliation.ok) {
    return { ok: false, error: `Standard budget does not reconcile: ${reconciliation.reason}`, reconciliation };
  }
  try {
    assertAmmoraV4Config(config, segments);
  } catch (err) {
    return { ok: false, error: `Standard Config failed SDK validation: ${err instanceof Error ? err.message : String(err)}`, reconciliation };
  }
  const { data } = buildCreateAmmoraV4Config(config, segments, input.partnerRecipient);
  return {
    ok: true,
    to: BLOCKED_CONFIG.registry as Address,
    data,
    config,
    segments,
    reconciliation,
  };
}
