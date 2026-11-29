import { NextResponse } from "next/server";
import { readUpload } from "@/lib/storage-adapter";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = readUpload(id);
  if (!found) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(found.bytes as unknown as BodyInit, {
    headers: { "Content-Type": found.mime, "Cache-Control": "public, max-age=86400" },
  });
}
