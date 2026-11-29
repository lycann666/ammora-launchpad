import { NextResponse } from "next/server";
import { buildCreateAmmoraV4Launch } from "@ammora-protocol/sdk";
import { LAUNCH_FACTORY, readRegistryConfig } from "@/lib/sdk-adapters";
import { BLOCKED_CONFIG, CHAIN_ID } from "@/lib/config";
import { isBlockedConfig } from "@/lib/config";
import { qualifiesAsStandard } from "@/lib/graduation";
import { readStore } from "@/lib/server-store";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// POST { name, symbol, metadataURI, tokenDecimals?, configId?, configHash? }
// Builds the UNSIGNED create-launch transaction for the connected wallet to
// review + sign. The Config is revalidated live on every call:
//  - Config #6 (or any config whose hash matches the blocked identity) is
//    refused — never silently replaced with another Config.
//  - A Config that does not qualify as Standard is refused with the reason.
//  - If no configId is given, the operator-recorded Standard Config is used;
//    if none is recorded, Create is unavailable with a guided action.
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Request body must be JSON." }, { status: 400 });
  }
  const name = String(body.name || "").trim();
  const symbol = String(body.symbol || "").trim();
  const metadataURI = String(body.metadataURI || "").trim();
  const tokenDecimals = Number(body.tokenDecimals ?? 9);
  if (!name || !symbol) {
    return NextResponse.json({ ok: false, error: "Token name and symbol are required." }, { status: 400 });
  }
  if (!Number.isInteger(tokenDecimals) || tokenDecimals < 0 || tokenDecimals > 18) {
    return NextResponse.json({ ok: false, error: "tokenDecimals must be an integer between 0 and 18." }, { status: 400 });
  }
  const recorded = readStore<{ configId: number; configHash: string } | null>("operator-config", null);
  const configId = Number(body.configId ?? recorded?.configId);
  const configHash = String(body.configHash ?? recorded?.configHash ?? "");
  if (!Number.isFinite(configId) || configId <= 0 || !/^0x[0-9a-fA-F]{64}$/.test(configHash)) {
    return NextResponse.json({
      ok: false,
      code: "NO_STANDARD_CONFIG",
      error:
        "No Standard 6.5 WETH Config is registered yet. Live Create is unavailable until the operator reviews and signs the Standard Config registration in the Operator workspace (Configs tab).",
      action: { label: "Open Operator → Configs", href: "/operator" },
    }, { status: 409 });
  }
  if (isBlockedConfig(CHAIN_ID, BLOCKED_CONFIG.registry, configId, configHash)) {
    return NextResponse.json({
      ok: false,
      code: "BLOCKED_CONFIG_6",
      error:
        "Config #6 is blocked for new launches. It reached its 0.05 WETH target but cannot graduate (missing base inventory for its graduation pool). Choose or register a different, fully reconciled policy — Config #6 is never silently replaced.",
      action: { label: "Open Operator → Configs", href: "/operator" },
    }, { status: 409 });
  }
  let live;
  try {
    live = await readRegistryConfig(configId);
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not read Config #${configId} from the live Registry: ${err instanceof Error ? err.message : "RPC error"}.`,
    }, { status: 502 });
  }
  if (live.configHash.toLowerCase() !== configHash.toLowerCase()) {
    return NextResponse.json({
      ok: false,
      code: "CONFIG_HASH_MISMATCH",
      error: `Config #${configId} on-chain has hash ${live.configHash}, not ${configHash}. The request refers to a different Config — re-check before creating.`,
    }, { status: 409 });
  }
  if (isBlockedConfig(CHAIN_ID, BLOCKED_CONFIG.registry, configId, live.configHash)) {
    return NextResponse.json({
      ok: false,
      code: "BLOCKED_CONFIG_6",
      error: "Config #6 is blocked for new launches even if the Registry reports it enabled.",
      action: { label: "Open Operator → Configs", href: "/operator" },
    }, { status: 409 });
  }
  if (!live.enabled) {
    return NextResponse.json({
      ok: false,
      code: "CONFIG_DISABLED",
      error: `Config #${configId} is currently disabled on the Registry. The operator must enable it (setEnabled) before it can be used for a launch.`,
      action: { label: "Open Operator → Configs", href: "/operator" },
    }, { status: 409 });
  }
  const check = qualifiesAsStandard({
    chainId: CHAIN_ID,
    registry: BLOCKED_CONFIG.registry,
    configId,
    configHash: live.configHash,
    quoteSymbol: live.quoteToken.toLowerCase() === "0x4200000000000000000000000000000000000006" ? "WETH" : live.quoteToken,
    quoteDecimals: 18,
    migrationQuoteThresholdRaw: BigInt(live.migrationQuoteThresholdRaw),
  });
  if (!check.ok) {
    return NextResponse.json({
      ok: false,
      code: "code" in check ? check.code : "NOT_STANDARD",
      error: `Config #${configId} does not qualify as the Standard 6.5 WETH profile: ${"reason" in check ? check.reason : "unknown reason"}. Register the Standard profile instead — no silent substitution is made.`,
      action: { label: "Open Operator → Configs", href: "/operator" },
    }, { status: 409 });
  }
  try {
    const { data, value } = buildCreateAmmoraV4Launch(
      { name, symbol, metadataURI, creatorMetadataURI: "", tokenDecimals },
      BigInt(configId),
      0n,
    );
    return NextResponse.json({
      ok: true,
      mode: "giwa",
      configId,
      configHash: live.configHash,
      tx: { to: LAUNCH_FACTORY as Address, data, value: value.toString() },
      note: "Unsigned transaction — review it in your wallet before signing. The launch is created by the LaunchFactory on GIWA Sepolia.",
    });
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: `Could not build the create-launch transaction: ${err instanceof Error ? err.message : String(err)}.`,
    }, { status: 500 });
  }
}
