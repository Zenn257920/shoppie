import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, products, variants } from "@/db/schema";
import { SHOP_NAME, SHOP_URL } from "./constants";
import { formatKs } from "./utils";

/**
 * Shoppie AI sales agent brain (2026-12-19), shared by the website
 * chat widget (/api/agent/chat) and the Telegram webhook
 * (/api/agent/telegram).
 *
 * Order of answering — FAQ first, AI second, human last:
 * 1. Fixed FAQ (delivery, payment, proof, refund, tracking) with the
 *    shop's real published rules. Never guessed values.
 * 2. Product questions answered from the live DB (name, price,
 *    per-variant stock). The agent never invents a product or price.
 * 3. Order status — website only, and only the signed-in customer's
 *    own latest orders. Telegram gets no order data (no identity
 *    verification there yet).
 * 4. Gemini, only when GEMINI_API_KEY is set in Vercel env (Kaung
 *    sets it himself; never in chat/git). The prompt pins it to the
 *    shop facts + live product list and forbids inventing prices,
 *    stock, discounts or policies.
 * 5. Fallback: human contact.
 */

export type AgentLang = "en" | "my";

const HUMAN_CONTACT: Record<AgentLang, string> = {
  en: `I can't answer that one yet. Please message the shop directly and a human will help you: ${SHOP_URL}`,
  my: `ဒီမေးခွန်းကို ကျွန်တော် မဖြေနိုင်သေးပါဘူး။ ဆိုင်ကို တိုက်ရိုက် message ပို့ပေးပါ၊ လူကိုယ်တိုင် ကူညီပေးပါမယ်: ${SHOP_URL}`,
};

function detectLang(text: string, hint?: string): AgentLang {
  if (hint === "my" || hint === "en") return hint;
  // Myanmar Unicode block → Burmese, otherwise English.
  return /[\u1000-\u109F]/.test(text) ? "my" : "en";
}

const FAQ: { keys: string[]; en: string; my: string }[] = [
  {
    keys: ["delivery fee", "delivery charge", "shipping", "ပို့ခ", "deli"],
    en: "Delivery is a flat 5,000 Ks per order. Yangon arrives within 2 days, other listed cities within 1 week.",
    my: "ပို့ခက တစ်အော်ဒါ 5,000 Ks ပါ။ ရန်ကုန်မြို့တွင်း ၂ ရက်အတွင်း၊ အခြားမြို့ကြီးများ ၁ ပတ်အတွင်း ရောက်ပါတယ်။",
  },
  {
    keys: ["how long", "when arrive", "eta", "ဘယ်နှစ်ရက်", "ဘယ်တော့"],
    en: "Yangon orders arrive within 2 days. Other listed cities take up to 1 week.",
    my: "ရန်ကုန်ဆို ၂ ရက်အတွင်း၊ အခြားမြို့ကြီးများဆို ၁ ပတ်အတွင်း ရောက်ပါတယ်။",
  },
  {
    keys: ["payment", "pay", "kbz", "wave", "cod", "cash", "ငွေ", "ပေးချေ"],
    en: "We accept Cash on Delivery (COD), KBZPay and WavePay. For KBZPay/WavePay, upload your payment slip at checkout and we verify it within 1 hour.",
    my: "COD (ပစ္စည်းရောက်မှ ငွေချေ), KBZPay, WavePay ရပါတယ်။ KBZPay/WavePay ဆို checkout မှာ payment slip တင်ပေးပါ၊ ၁ နာရီအတွင်း စစ်ပေးပါတယ်။",
  },
  {
    keys: ["slip", "proof", "verify", "screenshot", "စလစ်"],
    en: "After you upload a KBZPay/WavePay payment slip, the shop verifies it within 1 hour. Please upload your own slip — a slip already used by another account is rejected.",
    my: "KBZPay/WavePay slip တင်ပြီးရင် ၁ နာရီအတွင်း စစ်ပေးပါတယ်။ ကိုယ့် slip ကိုပဲ တင်ပေးပါ — တခြား account သုံးပြီးသား slip ဆို reject ဖြစ်ပါတယ်။",
  },
  {
    keys: ["refund", "return", "ပြန်အမ်း", "ငွေပြန်"],
    en: "If your order cannot be delivered, you get a full refund.",
    my: "အော်ဒါ မပို့နိုင်ရင် ငွေ အပြည့်အဝ ပြန်အမ်းပေးပါတယ်။",
  },
  {
    keys: ["track", "order status", "where is my order", "အော်ဒါ", "order"],
    en: "Log in and open My Orders to see your order status (Pending → Confirmed → Delivering → Delivered). Ask me here while logged in and I can check your latest order too.",
    my: "Login ဝင်ပြီး My Orders မှာ အော်ဒါ အခြေအနေ ကြည့်လို့ရပါတယ် (Pending → Confirmed → Delivering → Delivered)။ ဒီမှာလည်း login ဝင်ထားရင် နောက်ဆုံး အော်ဒါကို စစ်ပေးနိုင်ပါတယ်။",
  },
  {
    keys: ["promo", "voucher", "discount code", "coupon", "ပရိုမို"],
    en: "If you have a promo code, enter it at checkout — the discount applies to the items subtotal. I can't create or share codes here.",
    my: "Promo code ရှိရင် checkout မှာ ထည့်လို့ရပါတယ် — ပစ္စည်းဖိုးပေါ်မှာပဲ လျှော့ပေးတာပါ။ ဒီမှာ code အသစ် ထုတ်ပေးလို့ မရပါဘူး။",
  },
  {
    keys: ["hello", "hi", "hey", "မင်္ဂလာ", "hi pr"],
    en: `Hello! I'm the ${SHOP_NAME} assistant. Ask me about products, prices, stock, delivery or payment.`,
    my: `မင်္ဂလာပါ။ ကျွန်တော်က ${SHOP_NAME} assistant ပါ။ ပစ္စည်း၊ ဈေးနှုန်း၊ stock၊ ပို့ခ၊ ငွေချေနည်း မေးလို့ရပါတယ်။`,
  },
];

async function productAnswer(
  text: string,
  lang: AgentLang,
): Promise<string | null> {
  const lower = text.toLowerCase();
  const wantsProducts =
    /product|price|stock|size|color|colour|buy|shop|ပစ္စည်း|ဈေး|အင်္ကျီ|shirt|tee|t-shirt/.test(
      lower,
    );
  const [allProducts, allVariants] = await Promise.all([
    db.select().from(products),
    db.select().from(variants),
  ]);
  const matched = allProducts.filter((p) =>
    lower.includes(p.name.toLowerCase()),
  );
  const list = matched.length > 0 ? matched : wantsProducts ? allProducts : [];
  if (list.length === 0) return null;
  const lines = list.slice(0, 8).map((p) => {
    const vs = allVariants.filter((v) => v.productId === p.id);
    const inStock = vs.filter((v) => v.stock > 0);
    const stockText =
      inStock.length > 0
        ? inStock
            .map((v) => `${v.size}/${v.color}: ${v.stock}`)
            .join(", ")
        : lang === "my"
          ? "stock ကုန်နေပါတယ်"
          : "out of stock";
    return `• ${p.name} — ${formatKs(p.basePrice)} (${stockText}) ${SHOP_URL}/products/${p.id}`;
  });
  return (
    (lang === "my" ? "ရှိတဲ့ ပစ္စည်းတွေပါ:\n" : "Here's what we have:\n") +
    lines.join("\n")
  );
}

async function orderAnswer(
  userId: string,
  lang: AgentLang,
): Promise<string> {
  const mine = await db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt))
    .limit(3);
  if (mine.length === 0) {
    return lang === "my"
      ? "အော်ဒါ မရှိသေးပါဘူး။ ပစ္စည်းရွေးပြီး checkout လုပ်လို့ရပါတယ်။"
      : "You don't have any orders yet. Pick a product and check out to place one.";
  }
  const lines = mine.map(
    (o) =>
      `• ${o.createdAt.toISOString().slice(0, 10)} — ${o.status} — ${formatKs(o.totalAmount)}`,
  );
  return (
    (lang === "my" ? "သင့် နောက်ဆုံး အော်ဒါတွေပါ:\n" : "Your latest orders:\n") +
    lines.join("\n")
  );
}

async function geminiAnswer(
  text: string,
  lang: AgentLang,
): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const allProducts = await db.select().from(products).limit(30);
  const catalogue = allProducts
    .map((p) => `${p.name} (${p.category}) ${p.basePrice} Ks`)
    .join("; ");
  const prompt = [
    `You are the sales assistant for ${SHOP_NAME}, an online clothes shop in Myanmar (${SHOP_URL}).`,
    `Answer in ${lang === "my" ? "Burmese" : "English"}, short and friendly.`,
    "Facts you may use: delivery flat 5,000 Ks/order; Yangon within 2 days, other listed cities within 1 week; payment COD, KBZPay, WavePay; prepaid slip verified within 1 hour; full refund if undeliverable.",
    `Live catalogue (only these products exist): ${catalogue || "none"}.`,
    "Never invent products, prices, stock, discounts, promo codes or policies. If unsure, say a human will help.",
    `Customer: ${text}`,
  ].join("\n");
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
        signal: AbortSignal.timeout(15_000),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return reply || null;
  } catch {
    return null;
  }
}

export async function answerCustomer(input: {
  message: string;
  langHint?: string;
  /** Signed-in website user id; null for guests and Telegram. */
  userId: string | null;
}): Promise<string> {
  const text = input.message.trim().slice(0, 1000);
  const lang = detectLang(text, input.langHint);
  if (!text) return HUMAN_CONTACT[lang];
  const lower = text.toLowerCase();

  const wantsOrder =
    /track|order status|where is my order|my order|အော်ဒါ.*(အခြေ|ဘယ်|ရောက်)/.test(
      lower,
    );
  if (wantsOrder && input.userId) return orderAnswer(input.userId, lang);

  for (const faq of FAQ) {
    if (faq.keys.some((k) => lower.includes(k))) return faq[lang];
  }

  const product = await productAnswer(text, lang).catch(() => null);
  if (product) return product;

  const ai = await geminiAnswer(text, lang);
  if (ai) return ai;

  return HUMAN_CONTACT[lang];
}
