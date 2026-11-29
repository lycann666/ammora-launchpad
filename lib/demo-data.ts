// Deterministic DEMO fixtures. Clearly labeled sample data — never used as a
// fallback in live (GIWA) mode. All token addresses are fictional examples.

export type Phase = "curve" | "near" | "graduated";

export interface DemoToken {
  chainId: number;
  address: string;
  name: string;
  symbol: string;
  description: string;
  creator: string;
  creatorName: string;
  color: string;
  priceUsd: number;
  marketCapUsd: number;
  volume24hUsd: number;
  change24hPct: number;
  holders: number;
  buyers24h: number;
  ageHours: number;
  phase: Phase;
  quoteReserveWeth: number;
  targetWeth: number;
  targetLabel: string;
  supply: number;
  decimals: number;
  graduatedPool?: string;
  website?: string;
  x?: string;
  telegram?: string;
  featured?: boolean;
  trendingRank?: number;
}

const C = 91342;
function tok(partial: Omit<DemoToken, "chainId" | "decimals"> & { decimals?: number }): DemoToken {
  return { chainId: C, decimals: 9, ...partial };
}

export const DEMO_TOKENS: DemoToken[] = [
  tok({ address: "0xA11ce00000000000000000000000000000000001", name: "Aurora Finance", symbol: "AURA", description: "Community-owned yield router for GIWA testnet research.", creator: "0xC0ffee0000000000000000000000000000000001", creatorName: "Mira Chen", color: "#6d28d9", priceUsd: 0.0042, marketCapUsd: 184000, volume24hUsd: 42100, change24hPct: 18.4, holders: 812, buyers24h: 96, ageHours: 52, phase: "near", quoteReserveWeth: 5.9, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, website: "https://example.org/aurora", x: "https://x.com/aurora_fi", featured: true, trendingRank: 1 }),
  tok({ address: "0xB22d000000000000000000000000000000000002", name: "Harbor Coin", symbol: "HARB", description: "Harbor logistics rewards token for port communities.", creator: "0xC0ffee0000000000000000000000000000000002", creatorName: "Jonas Feld", color: "#0e7490", priceUsd: 0.0011, marketCapUsd: 48200, volume24hUsd: 12800, change24hPct: -6.2, holders: 341, buyers24h: 41, ageHours: 120, phase: "curve", quoteReserveWeth: 0.42, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, telegram: "https://t.me/harborcoin", featured: true, trendingRank: 4 }),
  tok({ address: "0xC33e000000000000000000000000000000000003", name: "Kite Protocol", symbol: "KITE", description: "Lightweight oracle feeds for small teams.", creator: "0xC0ffee0000000000000000000000000000000003", creatorName: "Aya Okafor", color: "#b45309", priceUsd: 0.0098, marketCapUsd: 392000, volume24hUsd: 96400, change24hPct: 42.7, holders: 1204, buyers24h: 210, ageHours: 26, phase: "near", quoteReserveWeth: 6.1, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, website: "https://example.org/kite", x: "https://x.com/kiteprotocol", featured: true, trendingRank: 2 }),
  tok({ address: "0xD44f000000000000000000000000000000000004", name: "Meadow", symbol: "MDW", description: "Carbon-credit registry demo token.", creator: "0xC0ffee0000000000000000000000000000000004", creatorName: "Sofia Lind", color: "#15803d", priceUsd: 0.0027, marketCapUsd: 96500, volume24hUsd: 18700, change24hPct: 4.1, holders: 522, buyers24h: 58, ageHours: 200, phase: "curve", quoteReserveWeth: 1.8, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, featured: false, trendingRank: 7 }),
  tok({ address: "0xE55a000000000000000000000000000000000005", name: "Northlight", symbol: "NORTH", description: "Graduated community token — now trading in its AMM pool.", creator: "0xC0ffee0000000000000000000000000000000005", creatorName: "Elias Roth", color: "#1d4ed8", priceUsd: 0.0135, marketCapUsd: 812000, volume24hUsd: 154000, change24hPct: 9.8, holders: 2410, buyers24h: 188, ageHours: 720, phase: "graduated", quoteReserveWeth: 6.5, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, graduatedPool: "0xP001000000000000000000000000000000000005", website: "https://example.org/northlight", x: "https://x.com/northlight", featured: true, trendingRank: 3 }),
  tok({ address: "0xF66b000000000000000000000000000000000006", name: "Pebble", symbol: "PBL", description: "Micro-grants for open-source maintainers.", creator: "0xC0ffee0000000000000000000000000000000006", creatorName: "Ravi Menon", color: "#be185d", priceUsd: 0.0006, marketCapUsd: 21400, volume24hUsd: 5200, change24hPct: -12.9, holders: 198, buyers24h: 22, ageHours: 30, phase: "curve", quoteReserveWeth: 0.09, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, trendingRank: 9 }),
  tok({ address: "0xA77c000000000000000000000000000000000007", name: "Quill DAO", symbol: "QUILL", description: "Writer collective governance token.", creator: "0xC0ffee0000000000000000000000000000000007", creatorName: "Mira Chen", color: "#7c3aed", priceUsd: 0.0061, marketCapUsd: 244000, volume24hUsd: 38900, change24hPct: 22.3, holders: 967, buyers24h: 121, ageHours: 96, phase: "near", quoteReserveWeth: 5.4, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, x: "https://x.com/quilldao", featured: true, trendingRank: 5 }),
  tok({ address: "0xB88d000000000000000000000000000000000008", name: "Relay One", symbol: "RLY1", description: "Cross-chain message relay incentives.", creator: "0xC0ffee0000000000000000000000000000000008", creatorName: "Tom Becker", color: "#0369a1", priceUsd: 0.0033, marketCapUsd: 132000, volume24hUsd: 27400, change24hPct: -2.4, holders: 688, buyers24h: 64, ageHours: 340, phase: "curve", quoteReserveWeth: 2.6, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, trendingRank: 8 }),
  tok({ address: "0xC99e000000000000000000000000000000000009", name: "Sable", symbol: "SABLE", description: "Graduated desert-conservation funding token.", creator: "0xC0ffee0000000000000000000000000000000009", creatorName: "Aya Okafor", color: "#92400e", priceUsd: 0.021, marketCapUsd: 1240000, volume24hUsd: 221000, change24hPct: 5.6, holders: 3120, buyers24h: 240, ageHours: 1500, phase: "graduated", quoteReserveWeth: 6.5, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, graduatedPool: "0xP001000000000000000000000000000000000009", website: "https://example.org/sable", trendingRank: 6 }),
  tok({ address: "0xD00f000000000000000000000000000000000010", name: "Tidepool", symbol: "TIDE", description: "Ocean cleanup rewards, community run.", creator: "0xC0ffee0000000000000000000000000000000010", creatorName: "Sofia Lind", color: "#0f766e", priceUsd: 0.0018, marketCapUsd: 64000, volume24hUsd: 9100, change24hPct: 11.2, holders: 410, buyers24h: 47, ageHours: 60, phase: "curve", quoteReserveWeth: 0.7, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000 }),
  tok({ address: "0xE11a000000000000000000000000000000000011", name: "Umbra", symbol: "UMBRA", description: "Privacy research grants token.", creator: "0xC0ffee0000000000000000000000000000000011", creatorName: "Jonas Feld", color: "#334155", priceUsd: 0.0052, marketCapUsd: 208000, volume24hUsd: 31200, change24hPct: -8.8, holders: 845, buyers24h: 73, ageHours: 480, phase: "curve", quoteReserveWeth: 3.9, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, trendingRank: 10 }),
  tok({ address: "0xF22b000000000000000000000000000000000012", name: "Vela", symbol: "VELA", description: "Sailing-club membership and regatta prizes.", creator: "0xC0ffee0000000000000000000000000000000012", creatorName: "Elias Roth", color: "#9d174d", priceUsd: 0.0077, marketCapUsd: 308000, volume24hUsd: 58400, change24hPct: 15.9, holders: 1102, buyers24h: 134, ageHours: 150, phase: "near", quoteReserveWeth: 6.32, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000, website: "https://example.org/vela", featured: true }),
  tok({ address: "0xA33c000000000000000000000000000000000013", name: "Wren", symbol: "WREN", description: "Bird-song archive community token.", creator: "0xC0ffee0000000000000000000000000000000013", creatorName: "Ravi Menon", color: "#a16207", priceUsd: 0.0009, marketCapUsd: 31500, volume24hUsd: 6800, change24hPct: 3.3, holders: 256, buyers24h: 29, ageHours: 18, phase: "curve", quoteReserveWeth: 0.21, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000 }),
  tok({ address: "0xB44d000000000000000000000000000000000014", name: "Zephyr", symbol: "ZEPH", description: "Wind-energy co-op shares (demo).", creator: "0xC0ffee0000000000000000000000000000000014", creatorName: "Tom Becker", color: "#155e75", priceUsd: 0.0049, marketCapUsd: 176000, volume24hUsd: 24900, change24hPct: -4.7, holders: 590, buyers24h: 52, ageHours: 260, phase: "curve", quoteReserveWeth: 4.4, targetWeth: 6.5, targetLabel: "Standard target — 6.5 WETH", supply: 1000000000 }),
  // Existing token with its ACTUAL (non-Standard) target — never relabeled.
  tok({ address: "0xC55e000000000000000000000000000000000015", name: "Old Harbor", symbol: "OHARB", description: "Early test launch with a small 0.05 WETH target (kept as created).", creator: "0xC0ffee0000000000000000000000000000000015", creatorName: "Mira Chen", color: "#64748b", priceUsd: 0.0004, marketCapUsd: 8900, volume24hUsd: 1200, change24hPct: 0.8, holders: 120, buyers24h: 8, ageHours: 2400, phase: "curve", quoteReserveWeth: 0.05, targetWeth: 0.05, targetLabel: "Original target — 0.05 WETH (as created)", supply: 1000000000 }),
];

export function tokenByAddress(chainId: number, address: string): DemoToken | undefined {
  return DEMO_TOKENS.find(
    (t) => t.chainId === chainId && t.address.toLowerCase() === address.toLowerCase(),
  );
}

export function tokenArtwork(t: DemoToken): string {
  const letter = t.symbol.slice(0, 1);
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><rect width='96' height='96' rx='18' fill='${t.color}'/><text x='48' y='62' font-family='Arial,sans-serif' font-size='42' font-weight='bold' fill='white' text-anchor='middle'>${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function progressPct(t: DemoToken): number {
  return Math.min(100, (t.quoteReserveWeth / t.targetWeth) * 100);
}

export function phaseLabel(t: DemoToken): string {
  if (t.phase === "graduated") return "Graduated";
  if (t.phase === "near") return "Near graduation";
  // Fully funded but migration not verified: it is NOT graduated (migration
  // is a separate, verified step), and "On curve" reads wrong next to a
  // 100% bar — give it its own label (UX-07).
  if (progressPct(t) >= 100) return "Target reached";
  return "On curve";
}

// ---- Trades / holders (deterministic per token) ----
export interface DemoTrade {
  time: string;
  side: "buy" | "sell";
  amountToken: number;
  amountQuote: number;
  priceUsd: number;
  account: string;
  hash: string;
}
export function tradesFor(t: DemoToken): DemoTrade[] {
  const seed = parseInt(t.address.slice(2, 6), 16);
  const rows: DemoTrade[] = [];
  for (let i = 0; i < 8; i++) {
    const buy = (seed + i * 7) % 3 !== 0;
    rows.push({
      time: `2026-11-29 ${String(8 - Math.floor(i / 2)).padStart(2, "0")}:${String(55 - i * 6).padStart(2, "0")}`,
      side: buy ? "buy" : "sell",
      amountToken: 1000 + ((seed + i * 131) % 9000),
      amountQuote: 0.01 + (((seed + i * 17) % 90) / 100),
      priceUsd: t.priceUsd * (1 + (((seed + i) % 11) - 5) / 100),
      account: `0x${((seed * 31 + i * 977) % 0xffff).toString(16).padStart(4, "0")}…${((i * 7919) % 0xffff).toString(16).padStart(4, "0")}`,
      hash: `0xdemo${t.symbol.toLowerCase()}trade${i}${seed.toString(16)}`,
    });
  }
  return rows;
}

export interface DemoHolder {
  address: string;
  balance: number;
  sharePct: number;
}
export function holdersFor(t: DemoToken): DemoHolder[] {
  const rows: DemoHolder[] = [];
  let remaining = 100;
  for (let i = 0; i < 8; i++) {
    const share = i === 0 ? 18.2 : Math.max(1.1, remaining * (0.22 - i * 0.02));
    remaining -= share;
    rows.push({
      address: i === 0 ? t.creator : `0xH01d${i}${t.symbol}${"0".repeat(30)}`.slice(0, 42),
      balance: (t.supply * share) / 100,
      sharePct: Math.round(share * 10) / 10,
    });
  }
  return rows;
}

// ---- Scenario personas (fictional preview only) ----
export const SCENARIOS = {
  visitor: { id: "visitor", label: "Visitor (disconnected)", address: null as string | null },
  holder: { id: "holder", label: "Holder — Dana (fictional)", address: "0xH01dEr000000000000000000000000000000000001" },
  creator: { id: "creator", label: "Creator — Mira Chen (fictional)", address: "0xC0ffee0000000000000000000000000000000001" },
  recipient: { id: "recipient", label: "Release recipient — Aya (fictional)", address: "0xRec1p000000000000000000000000000000000001" },
  operator: { id: "operator", label: "Operator (fictional preview)", address: "0x0perAt0r000000000000000000000000000000001" },
} as const;
export type ScenarioId = keyof typeof SCENARIOS;

export interface DemoHolding {
  token: DemoToken;
  balance: number;
  valueUsd: number | null;
}
export const HOLDER_HOLDINGS: { symbol: string; balance: number; valueUsd: number | null }[] = [
  { symbol: "AURA", balance: 48200, valueUsd: 202.44 },
  { symbol: "NORTH", balance: 12500, valueUsd: 168.75 },
  { symbol: "KITE", balance: 9400, valueUsd: 92.12 },
  { symbol: "SABLE", balance: 2100, valueUsd: 44.1 },
  { symbol: "OHARB", balance: 50000, valueUsd: null }, // no sourced price — unavailable, not zero
];

export interface DemoLock {
  id: string;
  token: string;
  tokenAddress: string;
  recipient: string;
  total: number;
  vested: number;
  claimed: number;
  claimable: number;
  nextRelease: string;
  status: "before-cliff" | "claimable" | "partial" | "complete";
  start: string;
  cliff: string;
  end: string;
}
export const DEMO_LOCKS: DemoLock[] = [
  { id: "0x10cK000000000000000000000000000000000001", token: "AURA", tokenAddress: DEMO_TOKENS[0].address, recipient: SCENARIOS.recipient.address!, total: 100000, vested: 25000, claimed: 0, claimable: 25000, nextRelease: "2026-12-15", status: "claimable", start: "2026-09-01", cliff: "2026-11-01", end: "2027-09-01" },
  { id: "0x10cK000000000000000000000000000000000002", token: "KITE", tokenAddress: DEMO_TOKENS[2].address, recipient: SCENARIOS.recipient.address!, total: 50000, vested: 12500, claimed: 12500, claimable: 0, nextRelease: "2027-01-01", status: "partial", start: "2026-10-01", cliff: "2026-12-01", end: "2027-10-01" },
  { id: "0x10cK000000000000000000000000000000000003", token: "NORTH", tokenAddress: DEMO_TOKENS[4].address, recipient: SCENARIOS.recipient.address!, total: 20000, vested: 0, claimed: 0, claimable: 0, nextRelease: "2027-03-01", status: "before-cliff", start: "2026-11-01", cliff: "2027-03-01", end: "2027-11-01" },
  { id: "0x10cK000000000000000000000000000000000004", token: "SABLE", tokenAddress: DEMO_TOKENS[8].address, recipient: SCENARIOS.recipient.address!, total: 8000, vested: 8000, claimed: 8000, claimable: 0, nextRelease: "—", status: "complete", start: "2025-11-01", cliff: "2025-11-01", end: "2026-11-01" },
];

export interface DemoRevenueRow {
  source: string;
  launch: string;
  asset: string;
  claimable: number;
  claimed: number;
  role: string;
}
export const DEMO_REVENUE: DemoRevenueRow[] = [
  { source: "Creator FeeVault", launch: "Aurora Finance (AURA)", asset: "WETH", claimable: 0.42, claimed: 1.18, role: "Creator" },
  { source: "Creator FeeVault", launch: "Quill DAO (QUILL)", asset: "WETH", claimable: 0.18, claimed: 0.64, role: "Creator" },
  { source: "Partner fee", launch: "Northlight (NORTH)", asset: "WETH", claimable: 0.07, claimed: 0.31, role: "Partner" },
  { source: "LP fees — NORTH/WETH pool", launch: "Northlight (NORTH)", asset: "WETH", claimable: 0.11, claimed: 0.09, role: "Liquidity provider" },
];

export interface DemoPosition {
  key: string;
  model: string;
  pool: string;
  token: string;
  principalUsd: number;
  feesUsd: number;
  owner: string;
}
export const DEMO_POSITIONS: DemoPosition[] = [
  { key: "arlv1-1001", model: "ARL v1", pool: "NORTH / WETH", token: "NORTH", principalUsd: 1240, feesUsd: 86.4, owner: SCENARIOS.holder.address! },
  { key: "almm-204", model: "ALMM", pool: "AURA / WETH", token: "AURA", principalUsd: 640, feesUsd: 22.1, owner: SCENARIOS.holder.address! },
];

export interface DemoEarnProgram {
  module: string;
  contract: string;
  title: string;
  status: "available" | "setup-required" | "not-configured";
  reason?: string;
  positionUsd?: number;
}
export const DEMO_EARN: DemoEarnProgram[] = [
  { module: "vault", contract: "0xVaU1t000000000000000000000000000000000001", title: "Harbor Vault — flexible deposit", status: "available", positionUsd: 320 },
  { module: "staking", contract: "0x5tAkE000000000000000000000000000000000001", title: "AURA staking v2", status: "available", positionUsd: 150 },
  { module: "presale", contract: "0xPre5a1e0000000000000000000000000000000001", title: "Meadow presale round 2", status: "setup-required", reason: "Presale escrow is not deployed on GIWA Sepolia yet. The operator must deploy it before participation opens." },
  { module: "merkle", contract: "0xMerK1e000000000000000000000000000000000001", title: "Season 1 community distribution", status: "not-configured", reason: "No Merkle root has been published for this program." },
];

export const DEMO_ACTIVITY = [
  { id: "op-1", type: "trade", token: "AURA", detail: "Bought 12,400 AURA for 0.052 WETH", status: "verified", time: "2026-11-29 08:12", hash: "0xdemoactivity0000000000000000000000000000000001" },
  { id: "op-2", type: "launch", token: "QUILL", detail: "Created Quill DAO (QUILL)", status: "verified", time: "2026-11-26 14:03", hash: "0xdemoactivity0000000000000000000000000000000002" },
  { id: "op-3", type: "claim", token: "AURA", detail: "Claimed 0.18 WETH creator fees", status: "verified", time: "2026-11-28 10:41", hash: "0xdemoactivity0000000000000000000000000000000003" },
  { id: "op-4", type: "trade", token: "KITE", detail: "Sold 4,000 KITE for 0.039 WETH", status: "pending", time: "2026-11-29 09:40", hash: "0xdemoactivity0000000000000000000000000000000004" },
  { id: "op-5", type: "liquidity", token: "NORTH", detail: "Added 0.5 WETH + 18,000 NORTH to ARL v1", status: "verified", time: "2026-11-27 16:22", hash: "0xdemoactivity0000000000000000000000000000000005" },
];
