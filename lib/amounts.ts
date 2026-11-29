// Exact-arithmetic amount helpers. Token quantities are ALWAYS bigint /
// decimal strings at boundaries — never floating-point Number.

export function parseUnits(value: string, decimals: number): bigint {
  const [whole = "0", frac = ""] = value.trim().split(".");
  const padded = (frac + "0".repeat(decimals)).slice(0, decimals);
  const sign = whole.startsWith("-") ? -1n : 1n;
  const w = whole.replace("-", "");
  return sign * (BigInt(w === "" ? "0" : w) * 10n ** BigInt(decimals) + BigInt(padded || "0"));
}

export function formatUnits(value: bigint, decimals: number, precision: number = decimals): string {
  const neg = value < 0n;
  const abs = neg ? -value : value;
  const base = 10n ** BigInt(decimals);
  const whole = abs / base;
  const frac = abs % base;
  let fracStr = frac.toString().padStart(decimals, "0").slice(0, precision);
  fracStr = fracStr.replace(/0+$/, "");
  return `${neg ? "-" : ""}${whole.toString()}${fracStr ? "." + fracStr : ""}`;
}

export function formatCompact(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

export function formatNumber(n: number, digits = 2): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function shortAddress(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/** Fee split with exact denominators: returns per-recipient raw amounts + remainder. */
export function splitFee(
  totalRaw: bigint,
  sharesBps: { recipient: string; bps: number }[],
): { recipient: string; amountRaw: bigint }[] {
  const totalBps = sharesBps.reduce((s, x) => s + x.bps, 0);
  if (totalBps > 10000) throw new Error("Fee shares exceed 100% (10000 bps)");
  const out = sharesBps.map((s) => ({
    recipient: s.recipient,
    amountRaw: (totalRaw * BigInt(s.bps)) / 10000n,
  }));
  const allocated = out.reduce((s, x) => s + x.amountRaw, 0n);
  const remainder = totalRaw - allocated;
  if (remainder > 0n && out.length > 0) out[0].amountRaw += remainder;
  return out;
}

/** Allocation reconciliation: allocations must sum to totalSupply exactly. */
export function reconcileAllocations(
  totalSupplyRaw: bigint,
  allocations: { label: string; amountRaw: bigint }[],
): { ok: boolean; sumRaw: bigint; remainderRaw: bigint } {
  const sumRaw = allocations.reduce((s, a) => s + a.amountRaw, 0n);
  return { ok: sumRaw === totalSupplyRaw, sumRaw, remainderRaw: totalSupplyRaw - sumRaw };
}
