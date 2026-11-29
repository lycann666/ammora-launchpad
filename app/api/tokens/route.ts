import { NextResponse } from "next/server";
import { DEMO_TOKENS } from "@/lib/demo-data";
import { APP_MODE } from "@/lib/config";

export const dynamic = "force-dynamic";

// Discovery feed. DEMO mode returns the labeled sample feed.
// GIWA mode: no authorized indexer is configured, so the feed is
// setup-required — but a direct token address lookup stays available.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").toLowerCase();
  const phase = url.searchParams.get("phase") || "all";
  if (APP_MODE === "giwa") {
    return NextResponse.json({
      mode: "giwa",
      setupRequired: true,
      reason: "No authorized Ammora Data API is configured and bounded RPC discovery is not set up yet. Use a direct token address on the token page, or switch to DEMO mode to browse the sample feed.",
      tokens: [],
    });
  }
  let tokens = DEMO_TOKENS;
  if (phase !== "all") tokens = tokens.filter((t) => t.phase === phase);
  if (q) {
    tokens = tokens.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.symbol.toLowerCase().includes(q) ||
        t.address.toLowerCase().includes(q),
    );
  }
  return NextResponse.json({
    mode: "demo",
    label: "DEMO — sample data, not live chain data",
    updatedAt: new Date().toISOString(),
    count: tokens.length,
    tokens,
  });
}
