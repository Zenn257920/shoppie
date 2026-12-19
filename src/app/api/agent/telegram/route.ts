import { NextResponse } from "next/server";

// Gemini answers can take a while; don't let the platform kill
// the function before our own 25 s abort in shop-agent.ts.
export const maxDuration = 30;
import { answerCustomer } from "@/lib/shop-agent";

/**
 * POST /api/agent/telegram — Telegram bot webhook, same brain as the
 * website widget. No order data here: Telegram identity is not
 * verified against shop accounts yet.
 *
 * Setup (owner, one time):
 * 1. Create the bot with @BotFather, put the token in Vercel env
 *    TELEGRAM_BOT_TOKEN (same bot as the new-order alert is fine).
 * 2. Pick a random secret, put it in Vercel env
 *    TELEGRAM_WEBHOOK_SECRET.
 * 3. Register the webhook (replace <token>/<secret>):
 *    https://api.telegram.org/bot<token>/setWebhook?url=https://shoppie.kaunghtetzanthar.com/api/agent/telegram&secret_token=<secret>
 * Unset token → endpoint is a no-op 200 so Telegram never retries.
 */

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return NextResponse.json({ ok: true });
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (
    secret &&
    request.headers.get("x-telegram-bot-api-secret-token") !== secret
  ) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const update = (await request.json().catch(() => null)) as {
    message?: { chat?: { id?: number }; text?: string };
  } | null;
  const chatId = update?.message?.chat?.id;
  const text = update?.message?.text;
  if (!chatId || !text) return NextResponse.json({ ok: true });

  const reply = await answerCustomer({ message: text, userId: null });
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: reply }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  return NextResponse.json({ ok: true });
}
