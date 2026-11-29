import { NextResponse } from "next/server";
import { buildStandardConfigTx } from "@/lib/standard-config";
import { STANDARD_TARGET_RAW } from "@/lib/config";
import type { Address } from "viem";

export const dynamic = "force-dynamic";

// POST { partnerRecipient, leftoverReceiver }
// Validates the Standard 6.5 WETH proposal and returns the UNSIGNED
// Config-creation transaction for the operator wallet to review + sign.
// The sending wallet becomes the Config owner. Nothing is sent here.
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Request body must be JSON." }, { status: 400 });
  }
  const partnerRecipient = String(body.partnerRecipient || "");
  const leftoverReceiver = String(body.leftoverReceiver || "");
  if (!/^0x[0-9a-fA-F]{40}$/.test(partnerRecipient) || !/^0x[0-9a-fA-F]{40}$/.test(leftoverReceiver)) {
    return NextResponse.json({ ok: false, error: "partnerRecipient and leftoverReceiver must be valid addresses supplied by the operator." }, { status: 400 });
  }
  const built = buildStandardConfigTx({
    partnerRecipient: partnerRecipient as Address,
    leftoverReceiver: leftoverReceiver as Address,
  });
  if (!built.ok) {
    return NextResponse.json({ ok: false, error: built.error }, { status: 409 });
  }
  return NextResponse.json({
    ok: true,
    mode: "giwa",
    graduationTargetRaw: STANDARD_TARGET_RAW.toString(),
    tx: { to: built.to, data: built.data, value: "0" },
    reconciliation: built.reconciliation,
    note: "Unsigned transaction — the operator wallet reviews and signs it in the wallet. After it confirms, record the new Config ID (from the ConfigRegisteredV4 event / receipt) in the Operator workspace so Create can use it.",
  });
}
