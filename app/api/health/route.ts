import { NextResponse } from "next/server";
import { APP_MODE, CHAIN_ID, CHAIN_NAME, SDK_VERSION } from "@/lib/config";
import { readStore } from "@/lib/server-store";
import fs from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";

export async function GET() {
  const dataDir = path.join(process.cwd(), "data");
  const seed = readStore<{ version: number; seededAt: string }>("seed", { version: 0, seededAt: "" });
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
        status: seed.version >= 1 ? "ok" : "seeding",
        detail: seed.version >= 1 ? `Local JSON store, seed v${seed.version} (${seed.seededAt})` : "Seed not applied yet",
      },
      storage: {
        status: "ok",
        detail: `Local file storage at ${dataDir} (uploads + metadata), provider: local`,
      },
      worker: { status: "ok", detail: "In-process indexer worker: idle (bounded discovery; no crawler running)" },
    },
  };
  return NextResponse.json(health);
}
