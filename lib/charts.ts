// Deterministic candle adapter shared by the Lightweight Charts preview and
// (later) the Advanced Charts datafeed. DEMO candles are generated from a
// seeded PRNG keyed by token + resolution — never invented live data.

export interface Candle {
  time: number; // UTC seconds (Lightweight Charts intraday convention)
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type Resolution = "1m" | "5m" | "15m" | "1h" | "4h" | "1D";
export const RESOLUTIONS: Resolution[] = ["1m", "5m", "15m", "1h", "4h", "1D"];
export const RESOLUTION_SECONDS: Record<Resolution, number> = {
  "1m": 60,
  "5m": 300,
  "15m": 900,
  "1h": 3600,
  "4h": 14400,
  "1D": 86400,
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFromKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Generate deterministic candles ending at `endSec` (UTC seconds). */
export function candlesFor(
  tokenAddress: string,
  symbol: string,
  resolution: Resolution,
  basePrice: number,
  count = 120,
  endSec?: number,
): Candle[] {
  const step = RESOLUTION_SECONDS[resolution];
  const end = endSec ?? Math.floor(Date.now() / 1000 / step) * step;
  const rand = mulberry32(seedFromKey(`${tokenAddress}:${resolution}`));
  // Random-walk backwards from the current price so the last close matches.
  const closes: number[] = new Array(count);
  let price = basePrice;
  closes[count - 1] = price;
  for (let i = count - 2; i >= 0; i--) {
    const drift = (rand() - 0.5) * 0.04;
    price = Math.max(basePrice * 0.2, price / (1 + drift));
    closes[i] = price;
  }
  const out: Candle[] = [];
  for (let i = 0; i < count; i++) {
    const open = closes[i];
    const close = i + 1 < count ? closes[i + 1] : open * (1 + (rand() - 0.5) * 0.01);
    const high = Math.max(open, close) * (1 + rand() * 0.012);
    const low = Math.min(open, close) * (1 - rand() * 0.012);
    out.push({
      time: end - (count - 1 - i) * step,
      open,
      high,
      low,
      close,
      volume: Math.round(200 + rand() * 4800),
    });
  }
  return out;
}

export interface ChartDatasetKey {
  chainId: number;
  token: string;
  quote: string;
  venue: string;
  metric: "price" | "market-cap";
  denomination: "WETH" | "USD";
  resolution: Resolution;
}

export function datasetKeyLabel(k: ChartDatasetKey): string {
  return `chain ${k.chainId} · ${k.token.slice(0, 10)}… · ${k.quote} · ${k.venue} · ${k.metric} · ${k.denomination} · ${k.resolution}`;
}
