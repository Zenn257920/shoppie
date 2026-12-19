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
 *    per-variant stock). Burmese keywords (ဘောင်းဘီ, အင်္ကျီ, တီရှပ်,
 *    ပိုလို, ကလေး, ကျား/မ …) match product name/category/description.
 *    The agent never invents a product or price.
 * 3. Order status — website only, and only the signed-in customer's
 *    own latest orders. Telegram gets no order data (no identity
 *    verification there yet).
 * 4. Gemini, only when GEMINI_API_KEY is set in Vercel env (Kaung
 *    sets it himself; never in chat/git). Model from GEMINI_MODEL,
 *    default gemini-3.5-flash-lite (fast/cheap for chat; the
 *    bigger Flash models think at medium level by default and
 *    timed out at 20 s live) — gemini-2.0-flash was shut down by
 *    Google on 2026-06-01, which silently broke this step (every
 *    unknown question fell through to the human fallback). The
 *    prompt pins it to the shop facts + live product list.
 * 5. Fallback: human contact, only on real failure / no key.
 */

export type AgentLang = "en" | "my";

const HUMAN_CONTACT: Record<AgentLang, string> = {
  en: "Sorry, I don't know. Please call 09-666500045.",
  my: "မသိသေးပါဘူး။ 09-666500045 ကို ဆက်သွယ်ပေးပါ။",
};

/** Answer in the language the customer actually wrote; the site
 * toggle is only a hint for messages with no letters (e.g. "5000?"). */
export function detectLang(text: string, hint?: string): AgentLang {
  if (/[\u1000-\u109F]/.test(text)) return "my";
  if (/[a-zA-Z]/.test(text)) return "en";
  return hint === "my" ? "my" : "en";
}

const FAQ: { keys: string[]; en: string; my: string }[] = [
  {
    keys: ["delivery fee", "delivery charge", "shipping", "ပို့ခ", "deli"],
    en: "Delivery: 5,000 Ks per order. Yangon 2 days, other listed cities 1 week.",
    my: "ပို့ခ တစ်အော်ဒါ 5,000 Ks ပါ။ ရန်ကုန် ၂ ရက်၊ အခြားမြို့ကြီးများ ၁ ပတ်အတွင်းပါ။",
  },
  {
    keys: ["how long", "when arrive", "eta", "ဘယ်နှစ်ရက်", "ဘယ်တော့ရောက်"],
    en: "Yangon: within 2 days. Other listed cities: within 1 week.",
    my: "ရန်ကုန် ၂ ရက်အတွင်း၊ အခြားမြို့ကြီးများ ၁ ပတ်အတွင်းပါ။",
  },
  {
    keys: [
      "payment",
      "how to pay",
      "kbz",
      "wave",
      "cod",
      "cash on delivery",
      "ငွေချေ",
      "ငွေလွှဲ",
      "ငွေပေး",
    ],
    en: "COD, KBZPay or WavePay. Prepaid? Upload the slip at checkout — checked within 1 hour.",
    my: "COD, KBZPay, WavePay ရပါတယ်။ ကြိုလွှဲရင် checkout မှာ slip တင်ပေးပါ — ၁ နာရီအတွင်း စစ်ပေးပါတယ်။",
  },
  {
    keys: ["slip", "proof", "verify", "screenshot", "စလစ်", "ပြေစာ"],
    en: "Slips are checked within 1 hour. Please upload your own slip.",
    my: "Slip ကို ၁ နာရီအတွင်း စစ်ပေးပါတယ်။ ကိုယ့် slip ကိုပဲ တင်ပေးပါ။",
  },
  {
    keys: ["refund", "return policy", "ပြန်အမ်း", "ငွေပြန်"],
    en: "If we can't deliver your order, you get a full refund.",
    my: "အော်ဒါ မပို့နိုင်ရင် ငွေ အပြည့် ပြန်အမ်းပေးပါတယ်။",
  },
  {
    keys: [
      "track",
      "order status",
      "where is my order",
      "my order",
      "အော်ဒါ အခြေအနေ",
      "အော်ဒါအခြေအနေ",
    ],
    en: "Log in and open My Orders to see your order status.",
    my: "Login ဝင်ပြီး My Orders မှာ ကြည့်လို့ရပါတယ်။",
  },
  {
    keys: ["promo", "voucher", "discount code", "coupon", "ပရိုမို"],
    en: "Enter your promo code at checkout — it discounts the items subtotal.",
    my: "Promo code ကို checkout မှာ ထည့်ပါ — ပစ္စည်းဖိုးပေါ် လျှော့ပေးပါတယ်။",
  },
  {
    keys: ["hello", "hi", "hey", "မင်္ဂလာ"],
    en: `Hello! Ask me about ${SHOP_NAME} products, delivery or payment.`,
    my: "မင်္ဂလာပါ။ ပစ္စည်း၊ ပို့ခ၊ ငွေချေနည်း မေးနိုင်ပါတယ်။",
  },
];

/** True when `key` appears in `lower`. ASCII keys need word
 * boundaries — plain substring made "hi" match "shirt"/"shipping"
 * and hijack product questions into the greeting. */
function keyMatches(lower: string, key: string): boolean {
  if (/^[a-z0-9 ]+$/.test(key)) {
    return new RegExp(`(^|[^a-z0-9])${key.replace(/ /g, "\\s+")}([^a-z0-9]|$)`).test(
      lower,
    );
  }
  return lower.includes(key);
}

export function faqAnswer(text: string, lang: AgentLang): string | null {
  const lower = text.toLowerCase();
  for (const faq of FAQ) {
    if (faq.keys.some((k) => keyMatches(lower, k))) return faq[lang];
  }
  return null;
}

/**
 * Burmese/English product keyword groups. `query` terms are what a
 * customer types; `product` terms are matched against the live
 * product's name + category + description. Category groups
 * (men/women/kids/unisex) match the category field exactly-ish.
 * Note: bare "မ" is NOT a women keyword — it appears inside many
 * Burmese words; "မိန်းမ / အမျိုးသမီး / မိန်းကလေး" are the safe forms,
 * plus "ကျား/မ" written as a pair.
 */
const KEYWORD_GROUPS: {
  query: string[];
  product: string[];
  category?: string[];
}[] = [
  {
    query: ["ဘောင်းဘီ", "pants", "trousers", "shorts", "ဂျင်း", "jeans"],
    product: ["ဘောင်းဘီ", "pants", "trousers", "shorts", "jean", "ဂျင်း"],
  },
  {
    query: ["တီရှပ်", "t-shirt", "t shirt", "tee"],
    product: ["တီရှပ်", "t-shirt", "t shirt", "tee"],
  },
  {
    query: ["ပိုလို", "polo"],
    product: ["ပိုလို", "polo"],
  },
  {
    query: ["အင်္ကျီ", "ရှပ်", "shirt"],
    product: ["အင်္ကျီ", "ရှပ်", "shirt"],
  },
  {
    query: ["ဂါဝန်", "dress"],
    product: ["ဂါဝန်", "dress"],
  },
  {
    query: ["စကပ်", "skirt"],
    product: ["စကပ်", "skirt"],
  },
  {
    query: ["အနွေးထည်", "ဂျာကင်", "ကုတ်", "jacket", "hoodie", "sweater"],
    product: ["အနွေးထည်", "ဂျာကင်", "jacket", "hoodie", "sweater", "coat"],
  },
  {
    query: ["ကလေး", "kids", "kid", "children", "child"],
    product: ["ကလေး", "kids", "kid", "children"],
    category: ["kids", "kid", "children", "ကလေး"],
  },
  {
    query: ["အမျိုးသား", "ယောက်ျား", "ကျား", "men", "man", "male"],
    product: ["အမျိုးသား", "ယောက်ျား"],
    category: ["men", "man", "male", "အမျိုးသား"],
  },
  {
    query: ["အမျိုးသမီး", "မိန်းမ", "မိန်းကလေး", "ကျား/မ", "women", "woman", "female", "ladies"],
    product: ["အမျိုးသမီး", "မိန်းမ", "ဂါဝန်", "dress"],
    category: ["women", "woman", "female", "ladies", "အမျိုးသမီး"],
  },
  {
    query: ["unisex", "ကျား/မ ဝတ်"],
    product: ["unisex"],
    category: ["unisex"],
  },
];

export interface AgentProduct {
  id: string;
  name: string;
  category: string;
  description?: string | null;
  basePrice: number;
}

/** Which keyword groups the customer's text hits. */
function hitGroups(lower: string) {
  return KEYWORD_GROUPS.filter((g) =>
    g.query.some((q) => keyMatches(lower, q)),
  );
}

/**
 * Match live products for a customer question. Pure (no DB) so it
 * can be unit-tested with a mocked catalogue.
 * Returns null when the text is not a product question at all;
 * { matched: [], specific: true } when they asked for a kind of
 * product the shop does not have (answer honestly, don't fall
 * through to Gemini/fallback).
 */
export function matchProducts<T extends AgentProduct>(
  text: string,
  allProducts: T[],
): { matched: T[]; specific: boolean } | null {
  const lower = text.toLowerCase();
  let groups = hitGroups(lower);
  // "တီရှပ်" contains "ရှပ်" — a T-shirt question must not also pull
  // in every shirt. The specific group wins over the general one.
  const tshirt = KEYWORD_GROUPS[1];
  const shirt = KEYWORD_GROUPS[3];
  if (groups.includes(tshirt)) groups = groups.filter((g) => g !== shirt);

  const byKeyword = allProducts.filter((p) => {
    const haystack =
      `${p.name} ${p.category} ${p.description ?? ""}`.toLowerCase();
    return groups.some(
      (g) =>
        g.product.some((term) => haystack.includes(term)) ||
        (g.category?.some((c) => p.category.toLowerCase().includes(c)) ??
          false),
    );
  });

  // Direct name match, both ways: "Long Shirt ရှိလား" (query holds
  // the full name) and "ဘောင်းဘီရှိလား" (name ဘောင်းဘီတို holds the
  // asked-for core). Core = query minus question particles.
  const core = lower
    .replace(/ရှိလား|ရှိလဲ|ရှိသေးလား|လား|လဲ|ပါ|ရှင်|ခင်ဗျာ|\?/g, "")
    .trim();
  const byName = allProducts.filter((p) => {
    const name = p.name.toLowerCase();
    return (
      lower.includes(name) ||
      (core.length >= 3 && (name.includes(core) || core.includes(name)))
    );
  });

  const matched = [...new Set([...byName, ...byKeyword])];
  if (matched.length > 0) return { matched, specific: true };
  if (groups.length > 0) return { matched: [], specific: true };

  const wantsProducts =
    /product|price|stock|size|colou?r|buy|shop|ပစ္စည်း|ဈေး|အရောင်|ဆိုဒ်|ဝယ်|ဘာတွေရှိ|ဘာရှိ/.test(
      lower,
    );
  if (wantsProducts) return { matched: allProducts, specific: false };
  return null;
}

async function productAnswer(
  text: string,
  lang: AgentLang,
): Promise<string | null> {
  const [allProducts, allVariants] = await Promise.all([
    db.select().from(products),
    db.select().from(variants),
  ]);
  const result = matchProducts(text, allProducts);
  if (!result) return null;

  if (result.matched.length === 0) {
    // Asked for a kind we don't sell — say so, list what exists.
    const names = allProducts.slice(0, 8).map((p) => p.name).join(", ");
    return lang === "my"
      ? `အဲဒါမျိုး မရှိသေးပါဘူး။ ရှိတာတွေက: ${names}`
      : `We don't have that yet. We do have: ${names}`;
  }

  const lines = result.matched.slice(0, 8).map((p) => {
    const vs = allVariants.filter((v) => v.productId === p.id);
    const inStock = vs.filter((v) => v.stock > 0);
    const stockText =
      inStock.length > 0
        ? inStock.map((v) => `${v.size}/${v.color}: ${v.stock}`).join(", ")
        : lang === "my"
          ? "stock ကုန်နေပါတယ်"
          : "out of stock";
    return `• ${p.name} — ${formatKs(p.basePrice)} (${stockText})\n${SHOP_URL}/products/${p.id}`;
  });
  return (
    (lang === "my" ? "ရှိပါတယ်:\n" : "Yes, we have:\n") + lines.join("\n")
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
    return lang === "my" ? "အော်ဒါ မရှိသေးပါဘူး။" : "No orders yet.";
  }
  const lines = mine.map(
    (o) =>
      `• ${o.createdAt.toISOString().slice(0, 10)} — ${o.status} — ${formatKs(o.totalAmount)}`,
  );
  return (
    (lang === "my" ? "နောက်ဆုံး အော်ဒါတွေပါ:\n" : "Your latest orders:\n") +
    lines.join("\n")
  );
}

async function geminiAnswer(
  text: string,
  lang: AgentLang,
): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const allProducts = await db.select().from(products).limit(30);
  const catalogue = allProducts
    .map((p) => `${p.name} (${p.category}) ${p.basePrice} Ks`)
    .join("; ");
  const prompt = [
    `You are the sales assistant for ${SHOP_NAME}, an online clothes shop in Myanmar (${SHOP_URL}).`,
    `Answer in ${lang === "my" ? "Burmese" : "English"}, short and friendly (1-3 sentences).`,
    "Facts you may use: delivery flat 5,000 Ks/order; Yangon within 2 days, other listed cities within 1 week; payment COD, KBZPay, WavePay; prepaid slip verified within 1 hour; full refund if undeliverable; contact 09-666500045.",
    `Live catalogue (only these products exist): ${catalogue || "none"}.`,
    "Never invent products, prices, stock, discounts, promo codes or policies. If unsure, say to call 09-666500045.",
    `Customer: ${text}`,
  ].join("\n");
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        // Key in a header, never the URL (URLs end up in logs).
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          // No temperature: deprecated/ignored on current Flash
          // models. Thinking LOW keeps chat replies fast.
          generationConfig: {
            maxOutputTokens: 512,
            thinkingConfig: { thinkingLevel: "LOW" },
          },
        }),
        signal: AbortSignal.timeout(25_000),
      },
    );
    if (!res.ok) {
      // Log-safe: status + Google's error status string only —
      // never the key, prompt or customer text.
      const err = (await res.json().catch(() => null)) as {
        error?: { status?: string; message?: string };
      } | null;
      console.error(
        `[shop-agent] Gemini ${model} failed: HTTP ${res.status} ${err?.error?.status ?? ""} ${String(err?.error?.message ?? "").slice(0, 200)}`,
      );
      return null;
    }
    const data = (await res.json()) as {
      candidates?: {
        content?: { parts?: { text?: string }[] };
        finishReason?: string;
      }[];
    };
    const reply = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim();
    if (!reply) {
      console.error(
        `[shop-agent] Gemini ${model} returned no text (finishReason=${data.candidates?.[0]?.finishReason ?? "none"})`,
      );
      return null;
    }
    return reply;
  } catch (e) {
    console.error(
      `[shop-agent] Gemini ${model} request error: ${e instanceof Error ? e.name : "unknown"}`,
    );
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

  const faq = faqAnswer(text, lang);
  if (faq) return faq;

  const product = await productAnswer(text, lang).catch((e) => {
    console.error(
      `[shop-agent] product lookup failed: ${e instanceof Error ? e.name : "unknown"}`,
    );
    return null;
  });
  if (product) return product;

  // Unknown question → Gemini (when configured). Fallback only
  // when there is no key or Gemini really fails.
  const ai = await geminiAnswer(text, lang).catch(() => null);
  if (ai) return ai;

  return HUMAN_CONTACT[lang];
}
