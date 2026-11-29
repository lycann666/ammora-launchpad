// Application configuration — public values only (no secrets here).
// Server-only values live in .env.local and are validated at startup.

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "My Launchpad";
export const APP_MODE: "demo" | "giwa" =
  process.env.NEXT_PUBLIC_APP_MODE === "giwa" ? "giwa" : "demo";

export const CHAIN_ID = 91342;
export const CHAIN_NAME = "GIWA Sepolia";
export const CHAIN_NATIVE = "ETH";
export const CHAIN_RPC_URL =
  process.env.NEXT_PUBLIC_GIWA_RPC_URL || "https://sepolia-rpc.giwa.io";
export const CHAIN_EXPLORER_URL =
  process.env.NEXT_PUBLIC_GIWA_EXPLORER_URL ||
  "https://sepolia-explorer.giwa.io";

export const SDK_VERSION = "0.3.9";
export const SDK_MATH_VERSION = "0.3.0";
export const GENERATION = "auto-route";

// Quote assets supported for launches (testnet profile).
export const QUOTE_ASSETS = [
  { symbol: "WETH", decimals: 18, label: "Wrapped ETH (WETH)" },
  { symbol: "ETH", decimals: 18, label: "Native ETH (gas asset, wrapped on use)" },
] as const;

// ---- Graduation policy (owner-approved recommended target) ----
// Standard target — 6.5 WETH, net quote reserve on the curve.
// Exact raw units for an 18-decimal WETH quote asset.
export const STANDARD_TARGET_RAW = 6500000000000000000n;
export const STANDARD_TARGET_HUMAN = "6.5";
export const STANDARD_TARGET_SYMBOL = "WETH";
export const STANDARD_PROFILE_ID = "standard-6-5-weth";

// Blocked Config identity — never usable for new launches, even if enabled.
// GIWA Sepolia chain 91342, Registry 0x6d043014972b87406C4757a5f2d655A24e0b0aF9,
// Config 6, hash 0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667
export const BLOCKED_CONFIG = {
  chainId: 91342,
  registry: "0x6d043014972b87406C4757a5f2d655A24e0b0aF9",
  configId: 6,
  configHash:
    "0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667",
} as const;

export function isBlockedConfig(
  chainId: number,
  registry: string,
  configId: number,
  configHash: string,
): boolean {
  return (
    chainId === BLOCKED_CONFIG.chainId &&
    registry.toLowerCase() === BLOCKED_CONFIG.registry.toLowerCase() &&
    configId === BLOCKED_CONFIG.configId &&
    configHash.toLowerCase() === BLOCKED_CONFIG.configHash.toLowerCase()
  );
}

export function explorerTx(hash: string): string {
  return `${CHAIN_EXPLORER_URL}/tx/${hash}`;
}
export function explorerAddress(address: string): string {
  return `${CHAIN_EXPLORER_URL}/address/${address}`;
}
