import { NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/server-store";
import { isOperatorAuthenticated } from "@/lib/operator-auth";

export const dynamic = "force-dynamic";

export interface PublicSettings {
  appName: string;
  tagline: string;
  accent: string;
  socials: { label: string; url: string }[];
  supportEmail: string;
}

const DEFAULTS: PublicSettings = {
  appName: "My Launchpad",
  tagline: "Launch, trade and graduate tokens on GIWA Sepolia.",
  accent: "#6d28d9",
  socials: [],
  supportEmail: "",
};

export async function GET() {
  const settings = readStore<PublicSettings>("settings", DEFAULTS);
  return NextResponse.json(settings);
}

// Presentation settings only — never rewrites on-chain economics.
export async function POST(req: Request) {
  if (!(await isOperatorAuthenticated())) {
    return NextResponse.json({ ok: false, error: "Sign in as the operator first. DEMO preview roles cannot change settings." }, { status: 403 });
  }
  try {
    const body = (await req.json()) as Partial<PublicSettings>;
    const current = readStore<PublicSettings>("settings", DEFAULTS);
    const next: PublicSettings = {
      appName: typeof body.appName === "string" && body.appName.trim() ? body.appName.trim().slice(0, 60) : current.appName,
      tagline: typeof body.tagline === "string" ? body.tagline.slice(0, 160) : current.tagline,
      accent: typeof body.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(body.accent) ? body.accent : current.accent,
      socials: Array.isArray(body.socials)
        ? body.socials.filter((s) => s && typeof s.url === "string" && /^https:\/\//.test(s.url)).slice(0, 8)
        : current.socials,
      supportEmail: typeof body.supportEmail === "string" ? body.supportEmail.slice(0, 120) : current.supportEmail,
    };
    writeStore("settings", next);
    return NextResponse.json({ ok: true, settings: next });
  } catch {
    return NextResponse.json({ ok: false, error: "Could not save settings." }, { status: 400 });
  }
}
