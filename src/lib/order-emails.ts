import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user } from "@/db/schema";
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_PROOF_REQUIRED,
  SHOP_NAME,
  SHOP_URL,
  type PaymentMethod,
} from "./constants";
import { sendMail } from "./mail";
import { formatKs } from "./utils";

/**
 * Order notification emails (2026-12-14): when checkout creates an
 * order, the admin gets a "new order" mail (so the 1-hour proof
 * verification promise does not depend on opening /admin) and the
 * customer gets a Burmese confirmation.
 *
 * Sending must NEVER fail or block checkout: notifyOrderPlaced
 * catches everything, logs, and resolves. The checkout route calls
 * it inside next/server `after()`, so the customer is not kept
 * waiting on Gmail SMTP either.
 *
 * Admin recipients come from the `is_admin` flag on the user table
 * (same source of truth as require-admin.ts) — no hardcoded
 * personal email. If no admin row exists yet, the mail goes to
 * GMAIL_USER (the shop's own sending account) rather than nowhere.
 */

export interface OrderEmailLine {
  productName: string;
  size: string;
  color: string;
  quantity: number;
  priceEach: number;
}

export interface OrderEmailData {
  orderId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryAddress: string;
  /** e.g. "မြောက်ဒဂုံ (North Dagon)" */
  deliveryZoneName: string;
  /** Burmese ETA from delivery-zones.ts, e.g. "အော်ဒါအတည်ပြုပြီး ၂ ရက်အတွင်း" */
  deliveryEta: string;
  deliveryFeeKyats: number;
  paymentMethod: PaymentMethod;
  /** Promo code applied at checkout (null/absent = none). The
   * discount came off the items subtotal only, never the fee. */
  promoCode?: string | null;
  discountAmount?: number;
  totalAmount: number;
  lines: OrderEmailLine[];
}

/** True when the order actually got money off via a promo code. */
function hasDiscount(data: OrderEmailData): boolean {
  return (data.discountAmount ?? 0) > 0;
}

/** Customer-typed fields go into HTML mail — always escape them. */
function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function itemsText(lines: OrderEmailLine[]): string {
  return lines
    .map(
      (line) =>
        `- ${line.productName} (${line.size}, ${line.color}) × ${line.quantity} — ${formatKs(line.priceEach * line.quantity)}`,
    )
    .join("\n");
}

function itemsHtml(lines: OrderEmailLine[]): string {
  const rows = lines
    .map(
      (line) =>
        `<li>${escapeHtml(line.productName)} (${escapeHtml(line.size)}, ${escapeHtml(line.color)}) × ${line.quantity} — ${formatKs(line.priceEach * line.quantity)}</li>`,
    )
    .join("");
  return `<ul>${rows}</ul>`;
}

function adminEmail(data: OrderEmailData): {
  subject: string;
  text: string;
  html: string;
} {
  const method = PAYMENT_METHOD_LABELS[data.paymentMethod];
  const proofNote = PAYMENT_PROOF_REQUIRED.includes(data.paymentMethod)
    ? "Payment proof was uploaded with the order — please verify it in Admin → Orders (promised within 1 hour)."
    : "Cash on Delivery — collect payment when the order is delivered.";
  const subject = `New ${SHOP_NAME} order — ${formatKs(data.totalAmount)} (${method})`;
  const promoText = hasDiscount(data)
    ? `Promo (${data.promoCode}): -${formatKs(data.discountAmount ?? 0)}`
    : null;
  const promoHtml = hasDiscount(data)
    ? `Promo (${escapeHtml(data.promoCode ?? "")}): -${formatKs(data.discountAmount ?? 0)}<br>`
    : "";
  const text = [
    `New order ${data.orderId}`,
    "",
    itemsText(data.lines),
    ...(promoText ? [promoText] : []),
    `Delivery fee: ${formatKs(data.deliveryFeeKyats)}`,
    `Total: ${formatKs(data.totalAmount)}`,
    `Payment: ${method}`,
    proofNote,
    "",
    `Customer: ${data.customerName} (${data.customerPhone}, ${data.customerEmail})`,
    `Deliver to: ${data.deliveryZoneName} — ${data.deliveryAddress}`,
    "",
    `Open Admin → Orders: ${SHOP_URL}/admin/orders`,
  ].join("\n");
  const html = [
    `<p>New order <strong>${escapeHtml(data.orderId)}</strong></p>`,
    itemsHtml(data.lines),
    `<p>${promoHtml}Delivery fee: ${formatKs(data.deliveryFeeKyats)}<br>Total: <strong>${formatKs(data.totalAmount)}</strong><br>Payment: ${method}</p>`,
    `<p>${proofNote}</p>`,
    `<p>Customer: ${escapeHtml(data.customerName)} (${escapeHtml(data.customerPhone)}, ${escapeHtml(data.customerEmail)})<br>Deliver to: ${escapeHtml(data.deliveryZoneName)} — ${escapeHtml(data.deliveryAddress)}</p>`,
    `<p><a href="${SHOP_URL}/admin/orders">Open Admin → Orders</a></p>`,
  ].join("");
  return { subject, text, html };
}

function customerEmail(data: OrderEmailData): {
  subject: string;
  text: string;
  html: string;
} {
  const method = PAYMENT_METHOD_LABELS[data.paymentMethod];
  const paymentNote = PAYMENT_PROOF_REQUIRED.includes(data.paymentMethod)
    ? "ငွေလွှဲပြေစာ (payment proof) ကို ၁ နာရီအတွင်း စစ်ဆေးအတည်ပြုပေးပါမည်။"
    : "ပစ္စည်းရောက်ရှိချိန်မှ ငွေသားဖြင့် ပေးချေပါ။";
  const subject = `${SHOP_NAME} အော်ဒါ လက်ခံရရှိပါပြီ — ${formatKs(data.totalAmount)}`;
  const promoText = hasDiscount(data)
    ? `ပရိုမိုကုဒ် (${data.promoCode}): -${formatKs(data.discountAmount ?? 0)}`
    : null;
  const promoHtml = hasDiscount(data)
    ? `ပရိုမိုကုဒ် (${escapeHtml(data.promoCode ?? "")}): -${formatKs(data.discountAmount ?? 0)}<br>`
    : "";
  const text = [
    `မင်္ဂလာပါ ${data.customerName}၊`,
    "",
    "သင့်အော်ဒါကို လက်ခံရရှိပါပြီ။",
    `အော်ဒါနံပါတ်: ${data.orderId}`,
    "",
    itemsText(data.lines),
    ...(promoText ? [promoText] : []),
    `ပို့ခ: ${formatKs(data.deliveryFeeKyats)}`,
    `စုစုပေါင်း: ${formatKs(data.totalAmount)}`,
    `ငွေပေးချေမှု: ${method}`,
    paymentNote,
    "",
    `ပို့ဆောင်မည့်ဒေသ: ${data.deliveryZoneName}`,
    `ပို့ဆောင်ချိန်: ${data.deliveryEta}`,
    "ပို့ဆောင်၍ မရနိုင်ပါက ပေးချေထားသောငွေကို အပြည့်အဝ ပြန်အမ်းပေးပါမည်။",
    "",
    `အော်ဒါအခြေအနေ ကြည့်ရန်: ${SHOP_URL}/orders`,
    "",
    `ကျေးဇူးတင်ပါတယ်။\n${SHOP_NAME}`,
  ].join("\n");
  const html = [
    `<p>မင်္ဂလာပါ ${escapeHtml(data.customerName)}၊</p>`,
    `<p>သင့်အော်ဒါကို လက်ခံရရှိပါပြီ။<br>အော်ဒါနံပါတ်: ${escapeHtml(data.orderId)}</p>`,
    itemsHtml(data.lines),
    `<p>${promoHtml}ပို့ခ: ${formatKs(data.deliveryFeeKyats)}<br>စုစုပေါင်း: <strong>${formatKs(data.totalAmount)}</strong><br>ငွေပေးချေမှု: ${method}</p>`,
    `<p>${paymentNote}</p>`,
    `<p>ပို့ဆောင်မည့်ဒေသ: ${escapeHtml(data.deliveryZoneName)}<br>ပို့ဆောင်ချိန်: ${escapeHtml(data.deliveryEta)}</p>`,
    "<p>ပို့ဆောင်၍ မရနိုင်ပါက ပေးချေထားသောငွေကို အပြည့်အဝ ပြန်အမ်းပေးပါမည်။</p>",
    `<p><a href="${SHOP_URL}/orders">အော်ဒါအခြေအနေ ကြည့်ရန်</a></p>`,
    `<p>ကျေးဇူးတင်ပါတယ်။<br>${SHOP_NAME}</p>`,
  ].join("");
  return { subject, text, html };
}

/**
 * Send the admin + customer order emails. Never throws: every
 * failure is logged and swallowed so checkout always succeeds.
 * Never log the message body (it holds the customer's address).
 */
export async function notifyOrderPlaced(
  data: OrderEmailData,
): Promise<void> {
  const jobs: Promise<void>[] = [];

  jobs.push(
    sendMail({ to: data.customerEmail, ...customerEmail(data) }).catch(
      (error) => {
        console.error("Order confirmation email failed", error);
      },
    ),
  );

  try {
    const admins = await db
      .select({ email: user.email })
      .from(user)
      .where(eq(user.is_admin, true));
    const recipients = admins.map((admin) => admin.email).filter(Boolean);
    if (recipients.length === 0 && process.env.GMAIL_USER) {
      recipients.push(process.env.GMAIL_USER);
    }
    const mail = adminEmail(data);
    for (const to of recipients) {
      jobs.push(
        sendMail({ to, ...mail }).catch((error) => {
          console.error("Admin order notification email failed", error);
        }),
      );
    }
  } catch (error) {
    console.error("Admin order notification lookup failed", error);
  }

  await Promise.allSettled(jobs);
}
