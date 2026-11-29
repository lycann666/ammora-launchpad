import { describe, expect, it } from "vitest";
import { formatUnits, parseUnits, reconcileAllocations, splitFee } from "./amounts";

describe("parseUnits / formatUnits (exact bigint arithmetic)", () => {
  it("round-trips 6.5 WETH (18 decimals)", () => {
    const raw = parseUnits("6.5", 18);
    expect(raw).toBe(6500000000000000000n);
    expect(formatUnits(raw, 18)).toBe("6.5");
  });
  it("handles zero and small fractions", () => {
    expect(parseUnits("0", 9)).toBe(0n);
    expect(parseUnits("0.000000001", 9)).toBe(1n);
    expect(formatUnits(1n, 9)).toBe("0.000000001");
  });
  it("never uses floating point for token quantities", () => {
    // 0.1 + 0.2 in floats is 0.30000000000000004; bigint must be exact.
    expect(parseUnits("0.1", 18) + parseUnits("0.2", 18)).toBe(parseUnits("0.3", 18));
  });
});

describe("splitFee (bps denominators)", () => {
  it("splits exactly and assigns the remainder to the first recipient", () => {
    const out = splitFee(10001n, [
      { recipient: "creator", bps: 5000 },
      { recipient: "partner", bps: 3000 },
      { recipient: "protocol", bps: 2000 },
    ]);
    expect(out.reduce((s, x) => s + x.amountRaw, 0n)).toBe(10001n);
    expect(out[0].amountRaw).toBe(5001n); // 5000 + 1 remainder
  });
  it("rejects shares over 100%", () => {
    expect(() => splitFee(100n, [{ recipient: "a", bps: 10001 }])).toThrow();
  });
});

describe("reconcileAllocations", () => {
  it("passes when allocations sum to supply exactly", () => {
    const r = reconcileAllocations(1000n, [
      { label: "sale", amountRaw: 800n },
      { label: "migration", amountRaw: 150n },
      { label: "locked", amountRaw: 50n },
    ]);
    expect(r.ok).toBe(true);
    expect(r.remainderRaw).toBe(0n);
  });
  it("reports the remainder when allocations fall short", () => {
    const r = reconcileAllocations(1000n, [{ label: "sale", amountRaw: 800n }]);
    expect(r.ok).toBe(false);
    expect(r.remainderRaw).toBe(200n);
  });
});
