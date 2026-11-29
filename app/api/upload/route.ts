import { NextResponse } from "next/server";
import { ALLOWED_MIME, MAX_IMAGE_BYTES, magicMime, storeUpload } from "@/lib/storage-adapter";

export const dynamic = "force-dynamic";

// POST multipart form with field "file". Server validates real file bytes.
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || typeof file === "object" && !("arrayBuffer" in file)) {
      return NextResponse.json({ ok: false, error: "No file was uploaded. Choose an image file and try again." }, { status: 400 });
    }
    const f = file as File;
    if (f.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ ok: false, error: `File is too large (${(f.size / 1024 / 1024).toFixed(1)} MB). Maximum is 5 MB.` }, { status: 400 });
    }
    const bytes = Buffer.from(await f.arrayBuffer());
    const detected = magicMime(bytes);
    if (!detected || !ALLOWED_MIME.includes(detected)) {
      return NextResponse.json({ ok: false, error: "This file is not a supported image (PNG, JPEG, WebP or GIF). The file contents were checked, not just the name." }, { status: 400 });
    }
    const stored = storeUpload(bytes, detected);
    return NextResponse.json({ ok: true, ...stored, note: "Stored in local preview storage. Local URLs cannot become live token metadata — connect a storage provider in the operator setup for live launches." });
  } catch (err) {
    return NextResponse.json({ ok: false, error: `Upload failed: ${err instanceof Error ? err.message : "unknown error"}. Your draft was kept; try again.` }, { status: 500 });
  }
}
