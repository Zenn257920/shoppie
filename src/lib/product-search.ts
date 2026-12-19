/**
 * Shared product search synonyms (EN/မြန်မာ) — used by the shop
 * home search and the AI agent (src/lib/shop-agent.ts), so
 * "pants" finds ဘောင်းဘီတို in both places.
 * `query` = what a customer types; `product` = matched against
 * name + category + description; `category` = category field.
 */
export const PRODUCT_KEYWORD_GROUPS: {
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

export const SHOP_CATEGORIES = ["Men", "Women", "Unisex", "Kids"] as const;
export type ShopCategory = (typeof SHOP_CATEGORIES)[number];

/**
 * UI category for a stored category value. Legacy values that are
 * a garment type, not a wearer ("T-shirt"), show under Unisex.
 * Display/filter only — stored data is not changed.
 */
export function normalizeCategory(category: string): ShopCategory {
  const c = category.trim().toLowerCase();
  if (["men", "man", "male", "အမျိုးသား"].includes(c)) return "Men";
  if (["women", "woman", "female", "ladies", "အမျိုးသမီး"].includes(c)) return "Women";
  if (["kids", "kid", "children", "child", "ကလေး"].includes(c)) return "Kids";
  return "Unisex";
}

function termMatches(lower: string, term: string): boolean {
  if (/^[a-z0-9 ]+$/.test(term)) {
    return new RegExp(`(^|[^a-z0-9])${term.replace(/ /g, "\\s+")}`).test(lower);
  }
  return lower.includes(term);
}

/** Home search: name/category/description + synonym groups. */
export function matchesProductSearch(
  query: string,
  product: { name: string; category: string; description?: string | null },
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack =
    `${product.name} ${product.category} ${normalizeCategory(product.category)} ${product.description ?? ""}`.toLowerCase();
  if (haystack.includes(q)) return true;
  let groups = PRODUCT_KEYWORD_GROUPS.filter((g) =>
    g.query.some((term) => termMatches(q, term)),
  );
  // တီရှပ် contains ရှပ် — specific group wins (same rule as agent).
  const tshirt = PRODUCT_KEYWORD_GROUPS[1];
  const shirt = PRODUCT_KEYWORD_GROUPS[3];
  if (groups.includes(tshirt)) groups = groups.filter((g) => g !== shirt);
  return groups.some(
    (g) =>
      g.product.some((term) => haystack.includes(term)) ||
      (g.category?.some((c) => product.category.toLowerCase().includes(c)) ?? false),
  );
}
