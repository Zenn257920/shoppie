import { formatKs } from "@/lib/utils";
import {
  DELIVERY_FEE_KYATS,
  MAX_PROOF_FILE_MB,
  PAYMENT_METHOD_LABELS,
  WALLET_PAYMENT_PHONE,
  WALLET_PAYMENT_RECIPIENT,
  type PaymentMethod,
} from "@/lib/constants";

/**
 * Delivery + payment explainer, shown BEFORE any money moves (cart
 * summary + checkout). Only confirmed settings are stated as fact —
 * delivery areas, fee policy, delivery time, verification time and
 * the refund rule are NOT decided yet, so each is marked
 * "မသတ်မှတ်ရသေးပါ" (not set yet) instead of a made-up number
 * (DESIGN.md §18). When Kaung decides a value, put it in
 * src/lib/constants.ts and this component picks it up.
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
      <ul className="mt-2 space-y-1 text-muted-foreground">
        <li className="flex justify-between gap-2">
          <span>ပို့ဆောင်နိုင်တဲ့ ဒေသ</span>
          <span className="shrink-0 font-bold text-ink">
            မသတ်မှတ်ရသေးပါ
          </span>
        </li>
        <li className="flex justify-between gap-2">
          <span>ပို့ခ</span>
          <span className="shrink-0 font-bold text-ink">
            {DELIVERY_FEE_KYATS === 0
              ? "မသတ်မှတ်ရသေးပါ"
              : formatKs(DELIVERY_FEE_KYATS)}
          </span>
        </li>
        <li className="flex justify-between gap-2">
          <span>ကြာချိန်</span>
          <span className="shrink-0 font-bold text-ink">
            မသတ်မှတ်ရသေးပါ
          </span>
        </li>
      </ul>
      {DELIVERY_FEE_KYATS === 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          လက်ရှိအော်ဒါတွင် ပို့ခ ၀ ကျပ် ပေါင်းထားပါသည် — စုစုပေါင်းမှာ
          ပစ္စည်းဖိုးသာ ပါဝင်သည်။
        </p>
      )}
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
        <span className="font-bold text-ink">မသတ်မှတ်ရသေးပါ</span>
      </p>
      <p className="mt-1 text-muted-foreground">
        ငွေပြန်အမ်းခြင်း — အော်ဒါမပို့နိုင်ပါက ငွေပြန်အမ်းမည့်စည်းမျဉ်း{" "}
        <span className="font-bold text-ink">မသတ်မှတ်ရသေးပါ</span>။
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
