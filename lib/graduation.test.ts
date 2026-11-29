import { describe, expect, it } from "vitest";
import {
  qualifiesAsStandard,
  reconcileCurveBudget,
  standardPolicyProposal,
  type ConfigIdentity,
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
