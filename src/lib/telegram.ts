import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_PROOF_REQUIRED,
  SHOP_NAME,
  SHOP_URL,
} from "./constants";
import type { OrderEmailData } from "./order-emails";
import { formatKs } from "./utils";

/**
 * Telegram new-order alert (2026-12-19). When checkout creates an
 * order, the shop owner gets a Telegram message so the 1-hour proof
 * verification promise does not depend on email or opening /admin.
 *
 * Optional and fail-safe, exactly like the order emails:
 * - TELEGRAM_BOT_TOKEN + TELEGRAM_ADMIN_CHAT_ID unset (either one)
 *   → no-op. The shop works exactly as before.
 * - Any failure (network, bad token, Telegram down) is caught and
 *   logged; this function never throws, so checkout can never fail
 *   or wait on Telegram. The checkout route calls it inside
 *   next/server `after()`, after the response is sent.
 *
 * Setup (owner, one time): create a bot with @BotFather, put its
 * token in Vercel env TELEGRAM_BOT_TOKEN, message the bot once,
 * read the chat id from https://api.telegram.org/bot<token>/getUpdates,
 * put it in TELEGRAM_ADMIN_CHAT_ID. Never commit either value.
 */
export async function notifyOrderPlacedTelegram(
  data: OrderEmailData,
): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chatId) return;

  const method = PAYMENT_METHOD_LABELS[data.paymentMethod];
  const proofNote = PAYMENT_PROOF_REQUIRED.includes(data.paymentMethod)
    ? "Payment proof uploaded — please verify within 1 hour."
    : "Cash on Delivery — collect payment on delivery.";
  const lines = data.lines
    .map(
      (line) =>
        `- ${line.productName} (${line.size}, ${line.color}) × ${line.quantity} — ${formatKs(line.priceEach * line.quantity)}`,
    )
    .join("\n");
  const promoLine =
    (data.discountAmount ?? 0) > 0
      ? `\nPromo (${data.promoCode}): -${formatKs(data.discountAmount ?? 0)}`
      : "";
  const text = [
    `🛍 New ${SHOP_NAME} order — ${formatKs(data.totalAmount)} (${method})`,
    "",
    lines + promoLine,
    `Delivery fee: ${formatKs(data.deliveryFeeKyats)}`,
    `Total: ${formatKs(data.totalAmount)}`,
    proofNote,
    "",
    `Customer: ${data.customerName} (${data.customerPhone})`,
    `Deliver to: ${data.deliveryZoneName} — ${data.deliveryAddress}`,
    "",
    `Admin → Orders: ${SHOP_URL}/admin/orders`,
  ].join("\n");

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        // A hung Telegram API must not hang the after() task.
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!res.ok) {
      // Status only — never log the token, chat id or message body
      // (it holds the customer's address).
      console.error("Telegram order alert failed", res.status);
    }
  } catch (error) {
    console.error("Telegram order alert failed", error);
  }
}
