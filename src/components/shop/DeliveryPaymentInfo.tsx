"use client";

import { formatKs } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import {
  DELIVERY_FEE_PER_ORDER_KYATS,
  OTHER_MAJOR_CITIES,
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
 * Language: EN/မြန်မာ via t() — Burmese was the original copy and
 * stays verbatim in MY mode. Method names (KBZPay / WavePay / COD)
 * stay as-is.
 */
export function DeliveryInfo() {
  const { lang, t } = useLanguage();
  return (
    <section
      aria-label={t("delivery.aria")}
      className="rounded border border-ink/10 bg-surface p-4 text-sm"
    >
      <h2 className="font-serif text-base font-semibold">
        {t("delivery.title")}
      </h2>
      <p className="mt-2 text-muted-foreground">
        {t("delivery.areas", { count: YANGON_CITY_TOWNSHIPS.length })}
      </p>
      {/* The 8 other cities as chips — each city is one unbreakable
          unit, so a name never splits across lines on a narrow phone.
          The old "·"-separated paragraph broke long Burmese words
          mid-word on mobile (Kaung's screenshot, 2026-12-05). */}
      <ul
        className="mt-2 flex flex-wrap gap-1.5"
        aria-label={t("delivery.otherCities")}
      >
        {OTHER_MAJOR_CITIES.map((c) => (
          <li
            key={c.id}
            className="whitespace-nowrap rounded-full border border-ink/10 bg-cream px-2.5 py-1 text-xs font-bold text-ink"
          >
            {lang === "en" ? c.nameEn : c.name}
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
          <span>{t("delivery.feeLabel")}</span>
          <span className="font-bold text-ink">
            {t("delivery.feeValue", {
              fee: formatKs(DELIVERY_FEE_PER_ORDER_KYATS),
            })}
          </span>
        </li>
        <li className="flex flex-col gap-0.5">
          <span>{t("delivery.etaYangonLabel")}</span>
          <span className="font-bold text-ink">{t("delivery.etaYangon")}</span>
        </li>
        <li className="flex flex-col gap-0.5">
          <span>{t("delivery.etaOtherLabel")}</span>
          <span className="font-bold text-ink">{t("delivery.etaOther")}</span>
        </li>
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        {t("delivery.confirmNote")}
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
  const { t } = useLanguage();
  return (
    <div className="mb-4 rounded border border-ink/10 bg-surface p-4 text-sm">
      <p className="font-bold">
        {t("prepaid.title", { method: PAYMENT_METHOD_LABELS[method] })}
      </p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
        <li>
          {t("prepaid.step1", {
            total: formatKs(total),
            recipient: WALLET_PAYMENT_RECIPIENT,
            phone: WALLET_PAYMENT_PHONE,
          })}
        </li>
        <li>{t("prepaid.step2", { maxMb: MAX_PROOF_FILE_MB })}</li>
        <li>{t("prepaid.step3")}</li>
      </ol>
      <p className="mt-2 text-muted-foreground">
        {t("prepaid.verifyLabel")}{" "}
        <span className="font-bold text-ink">{t("prepaid.verifyValue")}</span>
      </p>
      <p className="mt-1 text-muted-foreground">
        {t("prepaid.refundLabel")}{" "}
        <span className="font-bold text-ink">{t("prepaid.refundValue")}</span>
        {". "}
        {t("prepaid.refundContact", { phone: WALLET_PAYMENT_PHONE })}
      </p>
    </div>
  );
}
