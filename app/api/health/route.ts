import { NextResponse } from "next/server";
import { APP_MODE, CHAIN_ID, CHAIN_NAME, SDK_VERSION } from "@/lib/config";
import { readStore } from "@/lib/server-store";
import path from "node:path";

export const dynamic = "force-dynamic";

export async function GET() {
  const dataDir = path.join(process.cwd(), "data");
  const store = readStore<{ version: number; seededAt: string; mode?: string }>("seed", { version: 0, seededAt: "" });
  const health = {
    status: "ok",
    app: "My Launchpad",
    mode: APP_MODE,
    chain: { id: CHAIN_ID, name: CHAIN_NAME },
    sdk: SDK_VERSION,
    time: new Date().toISOString(),
    services: {
      web: { status: "ok", detail: "Next.js App Router responding" },
      database: {
        status: store.version >= 1 ? "ok" : "seeding",
        detail: store.version >= 1 ? `Local JSON store (live mode, seed v${store.version})` : "Store not initialized yet",
      },
      storage: {
        status: "ok",
        detail: `Local file storage at ${dataDir} (uploads + metadata), provider: local — does not persist on serverless hosting`,
      },
      worker: { status: "ok", detail: "Bounded RPC discovery on demand (eth_getLogs, chunked); no background crawler running" },
    },
  };
  return NextResponse.json(health);
}
