import { NextResponse } from "next/server";

// Gemini answers can take a while; don't let the platform kill
// the function before our own 25 s abort in shop-agent.ts.
export const maxDuration = 30;
import { getCurrentUser } from "@/lib/auth";
import { answerCustomerRich } from "@/lib/shop-agent";

/**
 * POST /api/agent/chat — website chat widget backend.
 * Guests may ask FAQ/product questions; order status is answered
 * only for the signed-in customer's own orders (session user id).
 * Simple in-memory rate limit per IP (best-effort on serverless).
 */

const hits = new Map<string, { count: number; resetAt: number }>();
const LIMIT = 20;
const WINDOW_MS = 60_000;

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.resetAt < now) {
    hits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > LIMIT;
}

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many messages, please wait a minute." },
      { status: 429 },
    );
  }
  const body = (await request.json().catch(() => null)) as {
    message?: unknown;
    lang?: unknown;
  } | null;
  const message = typeof body?.message === "string" ? body.message : "";
  if (!message.trim()) {
    return NextResponse.json({ error: "Message required" }, { status: 400 });
  }
  const user = await getCurrentUser().catch(() => null);
  const { reply, products } = await answerCustomerRich({
    message,
    langHint: typeof body?.lang === "string" ? body.lang : undefined,
    userId: user?.id ?? null,
  });
  return NextResponse.json({ reply, products: products ?? [] });
}
