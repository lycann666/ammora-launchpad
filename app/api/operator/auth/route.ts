import { NextResponse } from "next/server";
import { issueOperatorCookie } from "@/lib/operator-auth";
import { getOperatorSecret } from "@/lib/operator-auth";

export const dynamic = "force-dynamic";

// POST { passphrase } — the passphrase is checked server-side only.
// GET returns the current auth state.
export async function POST(req: Request) {
  try {
    const { passphrase } = (await req.json()) as { passphrase?: string };
    if (!passphrase || passphrase !== getOperatorSecret()) {
      return NextResponse.json({ ok: false, error: "That passphrase does not match the operator passphrase for this installation." }, { status: 401 });
    }
    const cookie = await issueOperatorCookie();
    const res = NextResponse.json({ ok: true, authenticated: true, expiresInSeconds: cookie.maxAge });
    res.cookies.set(cookie.name, cookie.value, {
      httpOnly: true, sameSite: "strict", path: "/", maxAge: cookie.maxAge,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Sign-in failed. Try again." }, { status: 500 });
  }
}

export async function GET() {
  const { isOperatorAuthenticated } = await import("@/lib/operator-auth");
  return NextResponse.json({ authenticated: await isOperatorAuthenticated() });
}
