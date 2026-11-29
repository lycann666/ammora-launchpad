import { describe, expect, it } from "vitest";
import {
  measureSegmentBudget,
  qualifiesAsStandard,
  reconcileCurveBudget,
  reconcileSegmentBudget,
  standardPolicyProposal,
  type ConfigIdentity,
  type SegmentBudgetInput,
} from "./graduation";
import { BLOCKED_CONFIG, STANDARD_TARGET_RAW } from "./config";

describe("Standard 6.5 WETH policy", () => {
  it("uses exactly 6500000000000000000 raw units", () => {
    expect(STANDARD_TARGET_RAW).toBe(6500000000000000000n);
  });

  it("the proposal reconciles (supply, base and quote budgets)", () => {
    expect(reconcileCurveBudget(standardPolicyProposal())).toEqual({ ok: true });
  });

  it("rejects a curve whose supply cannot cover sale + migration + locked", () => {
    const bad = { ...standardPolicyProposal(), totalSupplyRaw: 900_000_000n * 10n ** 9n };
    const r = reconcileCurveBudget(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("INSUFFICIENT_BASE_SUPPLY");
  });

  it("rejects a zero migration-base requirement", () => {
    const bad = { ...standardPolicyProposal(), migrationBaseRequiredRaw: 0n };
    const r = reconcileCurveBudget(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("ZERO_MIGRATION_BASE");
  });

  it("rejects a curve that cannot collect the 6.5 WETH target", () => {
    // Capacity 6.4 WETH with a 6.0 WETH pool requirement: the pool budget
    // passes (net 6.3 >= 6.0), but 6.4 is still below the Standard target.
    const bad = {
      ...standardPolicyProposal(),
      quoteCapacityRaw: 6_400_000_000_000_000_000n,
      migrationQuoteRequiredRaw: 6_000_000_000_000_000_000n,
    };
    const r = reconcileCurveBudget(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("BELOW_STANDARD_TARGET");
  });
});

describe("Segment-level reconciliation (2026-11-29 redesign)", () => {
  // Numbers must match lib/standard-config.ts exactly.
  const NEW_SEGMENT = {
    lowerSqrtPrice: 34510698112661885445n,
    upperSqrtPrice: 86276745281654713614n,
    liquidity: 46014264150215847259560282279749063211n,
  };
  const OLD_SEGMENT = {
    // Config #6's segment, copied verbatim (the pre-fix Standard segment).
    lowerSqrtPrice: 2608763565087129600n,
    upperSqrtPrice: 6521908912614958212n,
    liquidity: 4347939275190934128234520079966493978n,
  };
  function segmentInput(segment: typeof NEW_SEGMENT, postMin: bigint, postMax: bigint, postLiq: bigint, saleAllocationRaw?: bigint): SegmentBudgetInput {
    const p = standardPolicyProposal();
    return {
      segments: [segment],
      startSqrtPrice: segment.lowerSqrtPrice,
      totalSupplyRaw: p.totalSupplyRaw,
      saleAllocationRaw: saleAllocationRaw ?? p.saleAllocationRaw,
      migrationBaseRequiredRaw: p.migrationBaseRequiredRaw,
      lockedBaseTotalRaw: p.lockedBaseTotalRaw,
      lockedBaseVestingTotalRaw: 0n,
      quoteCapacityRaw: p.quoteCapacityRaw,
      migrationQuoteRequiredRaw: p.migrationQuoteRequiredRaw,
      migrationQuoteThresholdRaw: STANDARD_TARGET_RAW,
      migrationBaseThresholdRaw: 0n,
      migrationQuoteFeeBps: 0,
      postMigrationSqrtMinPrice: postMin,
      postMigrationSqrtMaxPrice: postMax,
      postMigrationLiquidity: postLiq,
      migrationMode: 0,
    };
  }
  const NEW_INPUT = segmentInput(NEW_SEGMENT, 30183166127105871240n, 129415117922482070421n, 38824535376744621126300000000000000000n);
  const OLD_INPUT = segmentInput(OLD_SEGMENT, 2608763565087129600n, 13043817825229916424n, 4347939275190934128234520079966493978n);

  it("measures the redesigned segment exactly (800M sold, 7 WETH, 150M + 6.4 WETH migration)", () => {
    const m = measureSegmentBudget(NEW_INPUT);
    expect(m.maxBaseOutputRaw).toBe(800_000_000n * 10n ** 9n);
    expect(m.maxQuoteInputRaw).toBe(7n * 10n ** 18n);
    expect(m.grossMigrationBaseRaw).toBe(150_000_000n * 10n ** 9n);
    expect(m.grossMigrationQuoteRaw).toBe(6_400_000_000_000_000_000n);
    expect(m.quoteAfterMigrationFeeRaw).toBe(6_500_000_000_000_000_000n);
  });

  it("the redesigned segment reconciles (budget + segment checks agree)", () => {
    expect(reconcileSegmentBudget(NEW_INPUT)).toEqual({ ok: true });
    expect(reconcileCurveBudget(standardPolicyProposal(), NEW_INPUT)).toEqual({ ok: true });
  });

  it("rejects the old Config #6 segment against the Standard proposal", () => {
    const r = reconcileSegmentBudget(OLD_INPUT);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("CURVE_OVERSOLD");
    expect(reconcileCurveBudget(standardPolicyProposal(), OLD_INPUT).ok).toBe(false);
  });

  it("rejects the old segment on quote capacity even when the sale allocation is widened", () => {
    // Sale raised to the full supply so the oversold clause passes; the
    // 0.05 WETH capacity must then fail the quote clause — the original §0 defect.
    const widened = segmentInput(OLD_SEGMENT, 2608763565087129600n, 13043817825229916424n, 4347939275190934128234520079966493978n, 1_000_000_000n * 10n ** 9n);
    const m = measureSegmentBudget(widened);
    expect(m.maxQuoteInputRaw).toBe(50_000_000_000_000_000n);
    const r = reconcileSegmentBudget(widened);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("INSUFFICIENT_CURVE_QUOTE");
  });
});

describe("Config qualification", () => {
  const matching: ConfigIdentity = {
    chainId: 91342,
    registry: BLOCKED_CONFIG.registry,
    configId: 9,
    configHash: "0x0000000000000000000000000000000000000000000000000000000000000001",
    quoteSymbol: "WETH",
    quoteDecimals: 18,
    migrationQuoteThresholdRaw: STANDARD_TARGET_RAW,
  };

  it("qualifies an exact-match Config", () => {
    expect(qualifiesAsStandard(matching)).toEqual({ ok: true });
  });

  it("blocks Config #6 even if enabled", () => {
    const r = qualifiesAsStandard({ ...matching, configId: 6, configHash: BLOCKED_CONFIG.configHash });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("BLOCKED_CONFIG_6");
  });

  it("rejects a Config with a different target (no relabeling)", () => {
    const r = qualifiesAsStandard({ ...matching, migrationQuoteThresholdRaw: 50000000000000000n });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("TARGET_MISMATCH");
  });

  it("rejects a Config with the wrong quote asset", () => {
    const r = qualifiesAsStandard({ ...matching, quoteSymbol: "USDC", quoteDecimals: 6 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.code).toBe("QUOTE_MISMATCH");
  });
});
