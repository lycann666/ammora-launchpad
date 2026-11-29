import { NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/server-store";

export const dynamic = "force-dynamic";

export interface JournalEntry {
  id: string;
  operation: string;
  chainId: number;
  sender: string;
  hash: string | null;
  status: "draft" | "awaiting-signature" | "submitted" | "confirming" | "verified" | "reverted" | "rejected" | "unknown";
  detail: string;
  createdAt: string;
  updatedAt: string;
}

// Durable operation journal — never resend from an unknown outcome.
export async function GET() {
  const entries = readStore<JournalEntry[]>("ops-journal", []);
  return NextResponse.json({ entries: entries.slice().reverse() });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Partial<JournalEntry>;
    if (!body.operation || !body.sender) {
      return NextResponse.json({ ok: false, error: "An operation and a sender address are required." }, { status: 400 });
    }
    const entries = readStore<JournalEntry[]>("ops-journal", []);
    const entry: JournalEntry = {
      id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      operation: body.operation,
      chainId: body.chainId ?? 91342,
      sender: body.sender,
      hash: body.hash ?? null,
      status: body.status ?? "draft",
      detail: body.detail ?? "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    entries.push(entry);
    writeStore("ops-journal", entries);
    return NextResponse.json({ ok: true, entry });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not record the operation." }, { status: 400 });
  }
}
