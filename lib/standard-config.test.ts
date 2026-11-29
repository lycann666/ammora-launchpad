import { describe, expect, it } from "vitest";
import { assertAmmoraV4Config } from "@ammora-protocol/sdk";
import {
  buildStandardConfigTx,
  standardSegments,
  standardV4Config,
  STANDARD_POST_MIGRATION_LIQUIDITY,
  STANDARD_POST_MIGRATION_SQRT_MAX,
  STANDARD_POST_MIGRATION_SQRT_MIN,
  STANDARD_SEGMENT_LIQUIDITY,
  STANDARD_SEGMENT_UPPER_SQRT_PRICE,
  STANDARD_START_SQRT_PRICE,
  STANDARD_TOTAL_SUPPLY_RAW,
  STANDARD_WETH,
} from "./standard-config";
import { BLOCKED_CONFIG, STANDARD_TARGET_RAW } from "./config";
import { measureSegmentBudget, standardPolicyProposal } from "./graduation";

const TEST_WALLET = "0xf83216055c105F8983DD608E6601e3F39e319080" as const;

describe("Standard 6.5 WETH config (redesigned 2026-11-29)", () => {
  it("builds the unsigned createConfig tx (budget + SDK validation pass)", () => {
    const built = buildStandardConfigTx({ partnerRecipient: TEST_WALLET, leftoverReceiver: TEST_WALLET });
    expect(built.ok).toBe(true);
    expect(built.to?.toLowerCase()).toBe(BLOCKED_CONFIG.registry.toLowerCase());
    expect(built.data?.slice(0, 10)).toBe("0x99da4ed4"); // createConfig selector
    expect(built.reconciliation).toEqual({ ok: true });
  });

  it("passes assertAmmoraV4Config directly on the exact constants", () => {
    const config = standardV4Config({ partnerRecipient: TEST_WALLET, leftoverReceiver: TEST_WALLET });
    expect(() => assertAmmoraV4Config(config, standardSegments())).not.toThrow();
  });

  it("keeps every owner-approved profile target unchanged", () => {
    const config = standardV4Config({ partnerRecipient: TEST_WALLET, leftoverReceiver: TEST_WALLET });
    expect(config.quoteToken).toBe(STANDARD_WETH);
    expect(config.totalSupply).toBe(STANDARD_TOTAL_SUPPLY_RAW);
    expect(config.totalSupply).toBe(1_000_000_000n * 10n ** 9n);
    expect(config.tokenDecimals).toBe(9);
    expect(config.migrationQuoteThreshold).toBe(STANDARD_TARGET_RAW);
    expect(config.migrationQuoteThreshold).toBe(6500000000000000000n);
    expect(config.migrationBaseThreshold).toBe(0n);
    expect(config.migrationMode).toBe(0);
    expect(config.cliffFeeBps).toBe(100);
    expect(config.creatorShareOfNonProtocolBps).toBe(3000);
    expect(config.postMigrationFeeBps).toBe(100);
    const p = standardPolicyProposal();
    expect(p.saleAllocationRaw).toBe(800_000_000n * 10n ** 9n);
    expect(p.migrationBaseRequiredRaw).toBe(150_000_000n * 10n ** 9n);
    expect(p.lockedBaseTotalRaw).toBe(50_000_000n * 10n ** 9n);
    expect(p.quoteCapacityRaw).toBe(7n * 10n ** 18n);
    expect(p.migrationFeeRaw).toBe(100_000_000_000_000_000n);
  });

  it("uses the redesigned segment + post-migration constants", () => {
    const [seg] = standardSegments();
    expect(seg.lowerSqrtPrice).toBe(STANDARD_START_SQRT_PRICE);
    expect(seg.lowerSqrtPrice).toBe(34510698112661885445n);
    expect(seg.upperSqrtPrice).toBe(STANDARD_SEGMENT_UPPER_SQRT_PRICE);
    expect(seg.upperSqrtPrice).toBe(86276745281654713614n);
    expect(seg.liquidity).toBe(STANDARD_SEGMENT_LIQUIDITY);
    const config = standardV4Config({ partnerRecipient: TEST_WALLET, leftoverReceiver: TEST_WALLET });
    expect(config.startSqrtPrice).toBe(34510698112661885445n);
    expect(config.postMigrationSqrtMinPrice).toBe(STANDARD_POST_MIGRATION_SQRT_MIN);
    expect(config.postMigrationSqrtMinPrice).toBe(30183166127105871240n);
    expect(config.postMigrationSqrtMaxPrice).toBe(STANDARD_POST_MIGRATION_SQRT_MAX);
    expect(config.postMigrationSqrtMaxPrice).toBe(129415117922482070421n);
    expect(config.postMigrationLiquidity).toBe(STANDARD_POST_MIGRATION_LIQUIDITY);
    expect(config.postMigrationLiquidity).toBe(38824535376744621126300000000000000000n);
  });

  it("measures the exact safety-doc invariants from the built config", () => {
    const config = standardV4Config({ partnerRecipient: TEST_WALLET, leftoverReceiver: TEST_WALLET });
    const p = standardPolicyProposal();
    const m = measureSegmentBudget({
      segments: standardSegments(),
      startSqrtPrice: config.startSqrtPrice,
      totalSupplyRaw: config.totalSupply,
      saleAllocationRaw: p.saleAllocationRaw,
      migrationBaseRequiredRaw: p.migrationBaseRequiredRaw,
      lockedBaseTotalRaw: p.lockedBaseTotalRaw,
      lockedBaseVestingTotalRaw: 0n,
      quoteCapacityRaw: p.quoteCapacityRaw,
      migrationQuoteRequiredRaw: p.migrationQuoteRequiredRaw,
      migrationQuoteThresholdRaw: config.migrationQuoteThreshold,
      migrationBaseThresholdRaw: config.migrationBaseThreshold,
      migrationQuoteFeeBps: config.migrationQuoteFeeBps,
      postMigrationSqrtMinPrice: config.postMigrationSqrtMinPrice,
      postMigrationSqrtMaxPrice: config.postMigrationSqrtMaxPrice,
      postMigrationLiquidity: config.postMigrationLiquidity,
      migrationMode: config.migrationMode,
    });
    // totalSupply >= worstCaseSold + grossMigrationBase + locked (exact equality)
    expect(config.totalSupply).toBe(m.maxBaseOutputRaw + m.grossMigrationBaseRaw + p.lockedBaseTotalRaw);
    // quote after fees >= gross migration quote (6.5 >= 6.4, 0.1 surplus)
    expect(m.quoteAfterMigrationFeeRaw - m.grossMigrationQuoteRaw).toBe(100_000_000_000_000_000n);
    // base reserve at migration >= grossMigrationBase + locked (exact equality)
    expect(config.totalSupply - m.maxBaseOutputRaw).toBe(m.grossMigrationBaseRaw + p.lockedBaseTotalRaw);
    expect(m.grossMigrationBaseRaw).toBeGreaterThan(0n);
  });
});
