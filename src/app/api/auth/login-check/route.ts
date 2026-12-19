import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";

/**
 * POST /api/auth/login-check — does an account exist for this email?
 *
 * Why: Better Auth deliberately returns one generic
 * INVALID_EMAIL_OR_PASSWORD for both cases, so the login form
 * cannot tell "wrong email" from "wrong password" (Kaung asked
 * for the distinction, 2026-12-19). The form calls this only
 * AFTER a failed sign-in with that code, then shows the matching
 * message (EN/မြန်မာ via i18n).
 *
 * Tradeoff, accepted by Kaung's request: this endpoint reveals
 * whether an email has an account (account enumeration). It is
 * rate-limited per IP and per email to slow probing; it returns
 * only a boolean — no name, id or any other account data.
 */

const hits = new Map<string, { count: number; resetAt: number }>();
const LIMIT = 10;
const WINDOW_MS = 60_000;

function rateLimited(key: string): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > LIMIT;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
  } | null;
  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  if (rateLimited(`ip:${ip}`) || rateLimited(`email:${email}`)) {
    return NextResponse.json(
      { error: "Too many tries. Wait a minute." },
      { status: 429 },
    );
  }

  // Case-insensitive: accounts may have been created with mixed
  // case, and the customer may type it differently at login.
  const rows = await db
    .select({ id: user.id })
    .from(user)
    .where(sql`lower(${user.email}) = ${email}`)
    .limit(1);

  return NextResponse.json({ exists: rows.length > 0 });
}
