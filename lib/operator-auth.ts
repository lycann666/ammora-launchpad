// Operator session: a server-side passphrase (env OPERATOR_PASSPHRASE, or a
// locally generated secret in data/operator-secret.json, mode 0600) issues an
// expiring httpOnly cookie. DEMO scenario preview never sets this cookie and
// never grants API authority.

import { cookies } from "next/headers";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const OPERATOR_COOKIE = "ml_operator";
const COOKIE_MAX_AGE = 8 * 60 * 60; // 8 hours

function secretPath(): string {
  return path.join(process.cwd(), "data", "operator-secret.json");
}

export function getOperatorSecret(): string {
  const env = process.env.OPERATOR_PASSPHRASE;
  if (env && env.length >= 8) return env;
  const file = secretPath();
  try {
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as { secret: string };
      if (parsed.secret) return parsed.secret;
    }
  } catch { /* fall through to generation */ }
  const secret = crypto.randomBytes(24).toString("hex");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ secret, createdAt: new Date().toISOString() }), { mode: 0o600 });
  return secret;
}

function tokenFor(secret: string): string {
  return crypto.createHmac("sha256", secret).update("my-launchpad-operator-v1").digest("hex");
}

export async function issueOperatorCookie(): Promise<{ name: string; value: string; maxAge: number }> {
  return { name: OPERATOR_COOKIE, value: tokenFor(getOperatorSecret()), maxAge: COOKIE_MAX_AGE };
}

export async function isOperatorAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(OPERATOR_COOKIE)?.value;
  if (!token) return false;
  const expected = tokenFor(getOperatorSecret());
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
