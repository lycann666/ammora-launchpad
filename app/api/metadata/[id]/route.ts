import { NextResponse } from "next/server";
import { readMetadata, storeMetadata } from "@/lib/storage-adapter";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const obj = (await req.json()) as Record<string, unknown>;
    if (!obj || typeof obj !== "object" || !obj.name || !obj.symbol) {
      return NextResponse.json({ ok: false, error: "Token JSON needs at least a name and a symbol." }, { status: 400 });
    }
    if (obj.image && typeof obj.image !== "string") {
      return NextResponse.json({ ok: false, error: "The image field must be a URI string." }, { status: 400 });
    }
    const stored = storeMetadata(obj);
    return NextResponse.json({ ok: true, ...stored });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not parse the token JSON." }, { status: 400 });
  }
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = readMetadata(id);
  if (!raw) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(raw, { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=86400" } });
}
