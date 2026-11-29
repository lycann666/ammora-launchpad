// Storage adapters: local file storage (active) + provider registry.
// Local files do NOT persist on serverless hosting — connect a provider
// before publishing live token images/metadata.
// Cloudinary (recommended), Supabase Storage and Pinata are implemented as
// setup flows — their adapters stay "not-connected" until the operator
// connects an account through the authenticated operator setup. No secrets
// ever enter the browser or chat.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export type StorageProviderId = "local" | "cloudinary" | "supabase" | "pinata";

export interface StorageProviderState {
  id: StorageProviderId;
  name: string;
  role: string;
  status: "ready" | "not-connected" | "checking" | "error" | "quota-reached";
  detail: string;
  setupUrl: string;
}

export function providerStates(): StorageProviderState[] {
  return [
    {
      id: "local", name: "Local file storage", role: "Default; no external account",
      status: "ready",
      detail: "Project-owned files served by the local application and kept across restarts on this machine. Local files do NOT persist on serverless hosting. Localhost URLs cannot become live token metadata.",
      setupUrl: "",
    },
    {
      id: "cloudinary", name: "Cloudinary", role: "Recommended image-service option",
      status: "not-connected",
      detail: "No operator account connected yet. Connect once in the operator setup: official console → product environment → server-side credentials, then Test connection.",
      setupUrl: "https://cloudinary.com/console",
    },
    {
      id: "supabase", name: "Supabase Storage", role: "Alternative when the app uses Supabase",
      status: "not-connected",
      detail: "No Supabase project connected yet. The adapter is implemented; it needs a bucket with public reads and restricted writes.",
      setupUrl: "https://supabase.com/dashboard",
    },
    {
      id: "pinata", name: "Pinata public IPFS", role: "Alternative for content-addressed storage",
      status: "not-connected",
      detail: "No Pinata account connected yet. The adapter is implemented; it needs a server-side JWT and public-network pinning.",
      setupUrl: "https://app.pinata.cloud/",
    },
  ];
}

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");
const META_DIR = path.join(process.cwd(), "data", "metadata");

export const ALLOWED_MIME = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function magicMime(bytes: Buffer): string | null {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (bytes.length >= 6 && (bytes.subarray(0, 6).toString() === "GIF89a" || bytes.subarray(0, 6).toString() === "GIF87a")) return "image/gif";
  return null;
}

export interface StoredAsset {
  id: string;
  mime: string;
  size: number;
  sha256: string;
  url: string;
  provider: "local";
}

export function storeUpload(bytes: Buffer, mime: string): StoredAsset {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
  const ext = mime === "image/png" ? "png" : mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "gif";
  const id = `${sha256.slice(0, 16)}.${ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, id), bytes);
  return { id, mime, size: bytes.length, sha256, url: `/api/uploads/${id}`, provider: "local" };
}

export function readUpload(id: string): { bytes: Buffer; mime: string } | null {
  const safe = path.basename(id);
  const file = path.join(UPLOAD_DIR, safe);
  if (!fs.existsSync(file)) return null;
  const bytes = fs.readFileSync(file);
  const mime = magicMime(bytes) ?? "application/octet-stream";
  return { bytes, mime };
}

export function storeMetadata(obj: Record<string, unknown>): { id: string; uri: string } {
  fs.mkdirSync(META_DIR, { recursive: true });
  const raw = JSON.stringify(obj, null, 2);
  const sha256 = crypto.createHash("sha256").update(raw).digest("hex");
  const id = `${sha256.slice(0, 16)}.json`;
  fs.writeFileSync(path.join(META_DIR, id), raw);
  return { id, uri: `/api/metadata/${id}` };
}

export function readMetadata(id: string): string | null {
  const safe = path.basename(id);
  const file = path.join(META_DIR, safe);
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file, "utf8");
}
