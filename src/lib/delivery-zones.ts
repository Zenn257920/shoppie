// Delivery zones — the single place to edit where the shop delivers.
// Kaung confirmed these values 2026-12-04 (they replace the
// "မသတ်မှတ်ရသေးပါ" placeholders): the fee is 5,000 Ks PER ORDER
// (never per item), Yangon city delivers within 2 days of confirmation,
// the other major cities within 1 week. A place NOT listed here is NOT
// deliverable — never assume otherwise.
//
// Yangon city = the 33 YCDC townships ONLY (Yangon City Development
// Committee area). The rest of Yangon Region (Thanlyin, Kyauktan,
// Thongwa, Twantay, Kawhmu, Hlegu, Taikkyi, Hmawbi, Htantabin, Khayan
// and the others) is NOT Yangon city and is NOT in this list.
// Borderline, flagged for Kaung: Hlaingthaya was split into East/West
// in the 2022 reorganisation (kept as one entry here); Dala is only
// partly inside the city boundary (Twante District) and Seikkyi
// Kanaungto + Dala sit across the river (ferry) — confirm they stay.

export const DELIVERY_FEE_PER_ORDER_KYATS = 5000;

export const YANGON_CITY_ETA = "အော်ဒါအတည်ပြုပြီး ၂ ရက်အတွင်း";
export const OTHER_CITIES_ETA = "အော်ဒါအတည်ပြုပြီး ၁ ပတ်အတွင်း";

/** One deliverable place. `group` is only for the dropdown grouping. */
export interface DeliveryZone {
  id: string;
  /** Burmese name, shown in the dropdown. */
  name: string;
  /** English name, shown next to the Burmese name. */
  nameEn: string;
  group: "yangon" | "city";
  feeKyats: number;
  eta: string;
}

/** The 33 YCDC townships of Yangon city. */
export const YANGON_CITY_TOWNSHIPS: {
  id: string;
  name: string;
  nameEn: string;
}[] = [
  { id: "yangon-ahlon", name: "အလုံ", nameEn: "Ahlon" },
  { id: "yangon-bahan", name: "ဗဟန်း", nameEn: "Bahan" },
  { id: "yangon-botahtaung", name: "ဗိုလ်တထောင်", nameEn: "Botahtaung" },
  { id: "yangon-dagon", name: "ဒဂုံ", nameEn: "Dagon" },
  { id: "yangon-dagon-seikkan", name: "ဒဂုံဆိပ်ကမ်း", nameEn: "Dagon Seikkan" },
  { id: "yangon-east-dagon", name: "အရှေ့ဒဂုံ", nameEn: "East Dagon" },
  { id: "yangon-dala", name: "ဒလ", nameEn: "Dala" },
  { id: "yangon-dawbon", name: "ဒေါပုံ", nameEn: "Dawbon" },
  { id: "yangon-hlaing", name: "လှိုင်", nameEn: "Hlaing" },
  { id: "yangon-hlaingthaya", name: "လှိုင်သာယာ", nameEn: "Hlaingthaya" },
  { id: "yangon-insein", name: "အင်းစိန်", nameEn: "Insein" },
  { id: "yangon-kamayut", name: "ကမာရွတ်", nameEn: "Kamayut" },
  { id: "yangon-kyauktada", name: "ကျောက်တံတား", nameEn: "Kyauktada" },
  { id: "yangon-kyimyindaing", name: "ကြည့်မြင်တိုင်", nameEn: "Kyimyindaing" },
  { id: "yangon-lanmadaw", name: "လမ်းမတော်", nameEn: "Lanmadaw" },
  { id: "yangon-latha", name: "လသာ", nameEn: "Latha" },
  { id: "yangon-mayangon", name: "မရမ်းကုန်း", nameEn: "Mayangon" },
  { id: "yangon-mingala-taungnyunt", name: "မင်္ဂလာတောင်ညွန့်", nameEn: "Mingala Taungnyunt" },
  { id: "yangon-mingaladon", name: "မင်္ဂလာဒုံ", nameEn: "Mingaladon" },
  { id: "yangon-north-dagon", name: "မြောက်ဒဂုံ", nameEn: "North Dagon" },
  { id: "yangon-north-okkalapa", name: "မြောက်ဥက္ကလာ", nameEn: "North Okkalapa" },
  { id: "yangon-pabedan", name: "ပန်းဘဲတန်း", nameEn: "Pabedan" },
  { id: "yangon-pazundaung", name: "ပုဇွန်တောင်", nameEn: "Pazundaung" },
  { id: "yangon-sanchaung", name: "စမ်းချောင်း", nameEn: "Sanchaung" },
  { id: "yangon-seikkan", name: "ဆိပ်ကမ်း", nameEn: "Seikkan" },
  { id: "yangon-seikkyi-kanaungto", name: "ဆိပ်ကြီးခနောင်တို", nameEn: "Seikkyi Kanaungto" },
  { id: "yangon-shwepyitha", name: "ရွှေပြည်သာ", nameEn: "Shwepyitha" },
  { id: "yangon-south-dagon", name: "တောင်ဒဂုံ", nameEn: "South Dagon" },
  { id: "yangon-south-okkalapa", name: "တောင်ဥက္ကလာ", nameEn: "South Okkalapa" },
  { id: "yangon-tamwe", name: "တာမွေ", nameEn: "Tamwe" },
  { id: "yangon-thaketa", name: "သာကေတ", nameEn: "Thaketa" },
  { id: "yangon-thingangyun", name: "သင်္ဃန်းကျွန်း", nameEn: "Thingangyun" },
  { id: "yangon-yankin", name: "ရန်ကင်း", nameEn: "Yankin" },
];

/** The other major cities the shop delivers to. */
export const OTHER_MAJOR_CITIES: {
  id: string;
  name: string;
  nameEn: string;
}[] = [
  { id: "city-mandalay", name: "မန္တလေး", nameEn: "Mandalay" },
  { id: "city-naypyitaw", name: "နေပြည်တော်", nameEn: "Nay Pyi Taw" },
  { id: "city-bago", name: "ပဲခူး", nameEn: "Bago" },
  { id: "city-taunggyi", name: "တောင်ကြီး", nameEn: "Taunggyi" },
  { id: "city-mawlamyine", name: "မော်လမြိုင်", nameEn: "Mawlamyine" },
  { id: "city-pathein", name: "ပုသိမ်", nameEn: "Pathein" },
  { id: "city-pyay", name: "ပြည်", nameEn: "Pyay" },
  { id: "city-meiktila", name: "မိတ္ထီလာ", nameEn: "Meiktila" },
];

/** Every deliverable zone, in dropdown order. */
export const DELIVERY_ZONES: DeliveryZone[] = [
  ...YANGON_CITY_TOWNSHIPS.map((t) => ({
    id: t.id,
    name: t.name,
    nameEn: t.nameEn,
    group: "yangon" as const,
    feeKyats: DELIVERY_FEE_PER_ORDER_KYATS,
    eta: YANGON_CITY_ETA,
  })),
  ...OTHER_MAJOR_CITIES.map((c) => ({
    id: c.id,
    name: c.name,
    nameEn: c.nameEn,
    group: "city" as const,
    feeKyats: DELIVERY_FEE_PER_ORDER_KYATS,
    eta: OTHER_CITIES_ETA,
  })),
];

/**
 * The "my area is not listed" choice. NOT a deliverable zone —
 * getDeliveryZone() returns null for it, so the cart/checkout treat
 * it as undeliverable and block the order.
 */
export const OTHER_AREA_ID = "other";

/** The zone for an id, or null when it is not a deliverable zone. */
export function getDeliveryZone(
  id: string | null | undefined,
): DeliveryZone | null {
  if (!id) return null;
  return DELIVERY_ZONES.find((z) => z.id === id) ?? null;
}

/** True only for a real deliverable zone id (never "other", never ""). */
export function isDeliverableZone(id: string | null | undefined): boolean {
  return getDeliveryZone(id) !== null;
}
