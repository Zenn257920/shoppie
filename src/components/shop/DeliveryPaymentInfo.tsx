import { formatKs } from "@/lib/utils";
import {
  DELIVERY_FEE_PER_ORDER_KYATS,
  OTHER_CITIES_ETA,
  OTHER_MAJOR_CITIES,
  YANGON_CITY_ETA,
  YANGON_CITY_TOWNSHIPS,
} from "@/lib/delivery-zones";
import {
  MAX_PROOF_FILE_MB,
  PAYMENT_METHOD_LABELS,
  WALLET_PAYMENT_PHONE,
  WALLET_PAYMENT_RECIPIENT,
  type PaymentMethod,
} from "@/lib/constants";

/**
 * Delivery + payment explainer, shown BEFORE any money moves (cart
 * summary + checkout). The delivery values are CONFIRMED (Kaung,
 * 2026-12-04) and come from src/lib/delivery-zones.ts — the single
 * place to edit them: 5,000 Ks per order, Yangon city (33 YCDC
 * townships) within 2 days of confirmation, the other 8 major cities
 * within 1 week. Verification time and the refund rule are CONFIRMED
 * (Kaung, 2026-12-05): proof verified within 1 hour of upload; full
 * refund if the order cannot be delivered (DESIGN.md §18/§19).
 *
 * Language: Burmese — this is explanatory text for Myanmar buyers.
 * Method names (KBZPay / WavePay / COD) stay as-is.
 */
export function DeliveryInfo() {
  return (
    <section
      aria-label="Delivery information"
      className="rounded-[20px] border border-ink/10 bg-white p-4 text-sm"
    >
      <h2 className="font-display text-base font-extrabold tracking-[-0.02em]">
        ပို့ဆောင်မှု
      </h2>
      <p className="mt-2 text-muted-foreground">
        ပို့ဆောင်နိုင်တဲ့ ဒေသ — ရန်ကုန်မြို့တွင်း (
        {YANGON_CITY_TOWNSHIPS.length} မြို့နယ်)
      </p>
      {/* The 8 other cities as chips — each city is one unbreakable
          unit, so a name never splits across lines on a narrow phone.
          The old "·"-separated paragraph broke long Burmese words
          mid-word on mobile (Kaung's screenshot, 2026-12-05). */}
      <ul
        className="mt-2 flex flex-wrap gap-1.5"
        aria-label="အခြားမြို့ကြီးများ"
      >
        {OTHER_MAJOR_CITIES.map((c) => (
          <li
            key={c.id}
            className="whitespace-nowrap rounded-full border border-ink/10 bg-cream px-2.5 py-1 text-xs font-bold text-ink"
          >
            {c.name}
          </li>
        ))}
      </ul>
      {/* Fee / ETA rows stack (label above, value below) at every
          width. The old `flex justify-between` with a `shrink-0`
          value squeezed the Burmese label into a ~40px column on
          phones (one character per line) — and the box also sits in
          the narrow cart aside on desktop, so no viewport breakpoint
          makes side-by-side safe. The value may wrap now too, only
          at spaces. */}
      <ul className="mt-3 space-y-2 text-muted-foreground">
        <li className="flex flex-col gap-0.5">
          <span>ပို့ခ</span>
          <span className="font-bold text-ink">
            တစ်အော်ဒါ {formatKs(DELIVERY_FEE_PER_ORDER_KYATS)}
          </span>
        </li>
        <li className="flex flex-col gap-0.5">
          <span>ကြာချိန် — ရန်ကုန်မြို့တွင်း</span>
          <span className="font-bold text-ink">{YANGON_CITY_ETA}</span>
        </li>
        <li className="flex flex-col gap-0.5">
          <span>ကြာချိန် — အခြားမြို့ကြီးများ</span>
          <span className="font-bold text-ink">{OTHER_CITIES_ETA}</span>
        </li>
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        အော်ဒါတင်ပြီးနောက် ဆိုင်က အတည်ပြုပေးပါမည်။
      </p>
    </section>
  );
}

/**
 * KBZPay / WavePay explainer — the transfer steps, in order, shown
 * BEFORE the buyer transfers. Replaces the old one-line transfer box;
 * the facts in it (amount, recipient, phone, screenshot step) are
 * unchanged. Verification time and the refund rule are not set yet,
 * so they say so instead of promising a time.
 */
export function PrepaidPaymentExplainer({
  method,
  total,
}: {
  method: Extract<PaymentMethod, "kbzpay" | "wavepay">;
  total: number;
}) {
  return (
    <div className="mb-4 rounded-[20px] border border-ink/10 bg-white p-4 text-sm">
      <p className="font-bold">
        {PAYMENT_METHOD_LABELS[method]} ဖြင့် ငွေပေးချေခြင်း
      </p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
        <li>
          စုစုပေါင်း {formatKs(total)} ကို {WALLET_PAYMENT_RECIPIENT} (
          <a
            className="font-bold text-ink underline"
            href={`tel:${WALLET_PAYMENT_PHONE}`}
          >
            {WALLET_PAYMENT_PHONE}
          </a>
          ) သို့ လွှဲပါ။
        </li>
        <li>
          လွှဲပြီးကြောင်း screenshot ကို အောက်တွင် တင်ပါ (JPG / PNG /
          WebP, {MAX_PROOF_FILE_MB} MB အထိ)။
        </li>
        <li>Admin က screenshot ကို စစ်ဆေးပြီး အော်ဒါကို အတည်ပြုပါမည်။</li>
      </ol>
      <p className="mt-2 text-muted-foreground">
        ငွေလွှဲအတည်ပြုချိန် —{" "}
        <span className="font-bold text-ink">proof တင်ပြီးနောက် ၁ နာရီအတွင်း</span>
      </p>
      <p className="mt-1 text-muted-foreground">
        ငွေပြန်အမ်းခြင်း —{" "}
        <span className="font-bold text-ink">အော်ဒါမပို့နိုင်ပါက ပေးထားတဲ့ငွေ အပြည့်ပြန်အမ်းမည်</span>။
        ဆိုင်ကို{" "}
        <a
          className="font-bold text-ink underline"
          href={`tel:${WALLET_PAYMENT_PHONE}`}
        >
          {WALLET_PAYMENT_PHONE}
        </a>{" "}
        သို့ ဆက်သွယ်ပါ။
      </p>
    </div>
  );
}
