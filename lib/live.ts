// Live token model — data that comes from GIWA Sepolia chain reads only.
// No fictional tokens, prices, holders or volumes live here. Anything the
// chain cannot tell us is shown as "not available", never invented.

import { formatUnits } from "./amounts";

export type LivePhase = "curve" | "near" | "graduated" | "target-reached";

export interface LiveToken {
  chainId: number;
  address: string; // base token
  curve: string; // ALC curve (V4 launch pool)
  name: string;
  symbol: string;
  decimals: number;
  totalSupplyRaw: string;
  description: string;
  creator: string;
  configId: number;
  configHash: string;
  status: number;
  statusLabel: "Active" | "Ready to migrate" | "Migrated" | "Unknown";
  quoteReserveRaw: string;
  quoteReserveWeth: number;
  targetWeth: number;
  targetRaw: string;
  baseReserveRaw: string;
  canonicalPool: string;
  blockNumber: string;
  createdBlock: string;
  createdTx: string;
}

export function livePhase(t: LiveToken): LivePhase {
  if (t.status === 3 || t.canonicalPool !== "0x0000000000000000000000000000000000000000") return "graduated";
  if (progressPct(t) >= 100) return "target-reached";
  if (progressPct(t) >= 80) return "near";
  return "curve";
}

export function progressPct(t: LiveToken): number {
  if (t.targetWeth <= 0) return 0;
  return Math.min(100, (t.quoteReserveWeth / t.targetWeth) * 100);
}

export function phaseLabel(t: LiveToken): string {
  const p = livePhase(t);
  if (p === "graduated") return "Graduated";
  if (p === "near") return "Near graduation";
  if (p === "target-reached") return "Target reached";
  return "On curve";
}

export function tokenArtwork(t: { symbol: string; name: string }): string {
  const letter = (t.symbol || "?").slice(0, 1).toUpperCase();
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='96' height='96'><rect width='96' height='96' rx='18' fill='#4c1d95'/><text x='48' y='62' font-family='Arial,sans-serif' font-size='42' font-weight='bold' fill='white' text-anchor='middle'>${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export function tokenUrl(t: LiveToken): string {
  return `/launch/${t.chainId}/${t.address}`;
}

export function wethFromRaw(raw: string): number {
  return Number(formatUnits(BigInt(raw), 18, 6));
}

export const NO_LAUNCHES_TITLE = "No launches found on GIWA Sepolia yet";
export const NO_LAUNCHES_BODY =
  "The discovery scan of recent blocks found no launches. Launches created through this app or any other launchpad on GIWA Sepolia will appear here once their LaunchCreated event is in the scanned range. You can also open any token directly by pasting its address.";
