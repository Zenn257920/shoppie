"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/lib/auth-client";
import {
  AVAILABLE_PAYMENT_METHODS,
  PAYMENT_METHODS,
  PAYMENT_PROOF_REQUIRED,
  type PaymentMethod,
} from "@/lib/constants";
import {
  OTHER_AREA_ID,
  getDeliveryZone,
} from "@/lib/delivery-zones";
import { formatKs } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n";
import { checkoutSchema } from "@/lib/checkout-schema";
import {
  DeliveryInfo,
  PrepaidPaymentExplainer,
} from "@/components/shop/DeliveryPaymentInfo";
import { DeliveryZoneSelect } from "@/components/shop/DeliveryZoneSelect";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { pastels } from "@/components/shop/ProductCard";
import {
  clearCart,
  selectCartItems,
  selectCartTotal,
  selectDeliveryZone,
  setDeliveryZone,
} from "@/store/cartSlice";

/** Checkout form draft in localStorage, so leaving checkout (to edit
 * the cart, say) and coming back keeps what was typed. The delivery
 * zone is NOT in here — it already persists in the cart state
 * (cartSlice, `shoppie:cart:v1`). The payment proof file/id is never
 * persisted. Cleared after a successful order. */
const CHECKOUT_DRAFT_KEY = "shoppie:checkout-draft:v1";

type CheckoutDraft = {
  name?: string;
  phone?: string;
  address?: string;
  paymentMethod?: PaymentMethod;
};

/** The empty-cart state — also the first paint before the cart hydrates
 * (see the mounted gate in CheckoutPage). */
function EmptyCart() {
  const { t } = useLanguage();
  return (
    <div className="py-12 text-center">
      <p className="text-muted-foreground">{t("checkout.empty")}</p>
      <Button asChild className="mt-4">
        <Link href="/">{t("common.continueShopping")}</Link>
      </Button>
    </div>
  );
}

function CheckoutLoading() {
  const { t } = useLanguage();
  return <div aria-label={t("checkout.loadingAria")} className="space-y-4">
    <Skeleton className="h-8 w-40" />
    {[0, 1, 2].map((i) => <Skeleton key={i} className="h-11 w-full rounded-full" />)}
    <Skeleton className="h-24 w-full rounded" />
    <Skeleton className="h-12 w-full rounded-full" />
  </div>;
}

/**
 * Checkout: name + phone + delivery address + payment method.
 * Signed-in accounts only — guests are sent to /login (the API 401s
 * them too). Name + phone prefill from the account; KBZPay / WavePay
 * need a payment proof screenshot.
 */
export default function CheckoutPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const items = useSelector(selectCartItems);
  const subtotal = useSelector(selectCartTotal);
  const { data: session, isPending: sessionPending } = useSession();

  // The cart lives in localStorage, which the server never sees — the
  // server always renders the empty state. Without this gate the client
  // renders the form during hydration and React logs a
  // hydration-mismatch error (seen in the mobile audit's console).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [proofFile, setProofFile] = useState<File | null>(null);
  /** The uploaded proof's id from /api/upload-proof (null until the
   * screenshot is uploaded). Kept across a failed submit so a retry
   * reuses the same proof instead of uploading twice. */
  const [proofId, setProofId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);
  /** Per-field errors from the Zod schema — same pattern as the admin
   * ProductFormFields (small text-destructive under the field, cleared
   * when the field is edited). */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  /** Promo code (batch 2): the typed code, the applied code with the
   * discount the server previewed for `subtotal`, and its error.
   * The discount is display-only here — checkout re-validates the
   * code against the server subtotal and is the authority. */
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountAmount: number;
    subtotal: number;
  } | null>(null);
  const [promoError, setPromoError] = useState("");
  const [applyingPromo, setApplyingPromo] = useState(false);
  /** Monotonic id so a slow validate response can never overwrite a
   * newer apply / re-validate / remove. */
  const promoRequestRef = useRef(0);

  // Restore the saved draft once, on mount (client only — localStorage
  // does not exist during SSR, and the mounted gate above keeps the
  // first paint identical to the server's). draftLoaded gates the save
  // effect below so the empty initial state can never overwrite a
  // saved draft before it is read. draftFieldsRef remembers which of
  // name/phone came from the draft, so the account prefill does not
  // overwrite what the customer typed last time.
  const [draftLoaded, setDraftLoaded] = useState(false);
  const draftFieldsRef = useRef({ name: false, phone: false });
  // Only save once the customer actually edits a field, so the
  // account prefill alone never becomes a stale draft.
  const draftDirtyRef = useRef(false);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CHECKOUT_DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as CheckoutDraft;
        if (typeof draft.name === "string" && draft.name) {
          setName(draft.name);
          draftFieldsRef.current.name = true;
        }
        if (typeof draft.phone === "string" && draft.phone) {
          setPhone(draft.phone);
          draftFieldsRef.current.phone = true;
        }
        if (typeof draft.address === "string" && draft.address) {
          setAddress(draft.address);
        }
        if (
          draft.paymentMethod &&
          AVAILABLE_PAYMENT_METHODS.includes(draft.paymentMethod)
        ) {
          setPaymentMethod(draft.paymentMethod);
        }
      }
    } catch {
      // Corrupted draft or blocked storage — start with a fresh form.
    }
    setDraftLoaded(true);
  }, []);

  // Prefill name + phone from the account once, when the session
  // arrives — only for fields the draft did not already fill. Waits
  // for the draft read so the two never race.
  const prefilledRef = useRef(false);
  useEffect(() => {
    if (draftLoaded && session?.user && !prefilledRef.current) {
      prefilledRef.current = true;
      if (!draftFieldsRef.current.name) setName(session.user.name ?? "");
      if (!draftFieldsRef.current.phone) setPhone(session.user.phone ?? "");
    }
  }, [session, draftLoaded]);

  // Save the draft as the customer types. The delivery zone already
  // persists in the cart state; the proof file/id is never saved.
  // After a successful order the draft is removed (see handleSubmit)
  // and placedOrderId stops this effect from writing it back.
  useEffect(() => {
    if (!draftLoaded || placedOrderId || !draftDirtyRef.current) return;
    try {
      window.localStorage.setItem(
        CHECKOUT_DRAFT_KEY,
        JSON.stringify({ name, phone, address, paymentMethod }),
      );
    } catch {
      // Storage full/blocked — the form still works without a draft.
    }
  }, [draftLoaded, placedOrderId, name, phone, address, paymentMethod]);

  // Guests can't check out — send them to /login (the API 401s them too),
  // and bring them back here after sign-in.
  useEffect(() => {
    if (mounted && !sessionPending && !session?.user) router.push("/login?next=/checkout");
  }, [mounted, sessionPending, session, router]);

  function clearFieldError(key: string) {
    setFieldErrors((errs) => {
      if (!(key in errs)) return errs;
      const next = { ...errs };
      delete next[key];
      return next;
    });
  }

  const needsProof = PAYMENT_PROOF_REQUIRED.includes(paymentMethod);
  // Delivery zone: picked in the cart or here — the choice lives in
  // the cart state, so both pages share it. The fee is 5,000 Ks per
  // order from the zone config (never per item); with no zone picked
  // the fee is unknown, so the total below never shows "Free" or
  // "0 Ks" — it says the fee is not included yet.
  const savedZoneId = useSelector(selectDeliveryZone);
  const [zoneId, setZoneId] = useState<string | null>(savedZoneId);
  const zone = getDeliveryZone(zoneId);
  const isOtherArea = zoneId === OTHER_AREA_ID;
  const deliverable = zone !== null;
  const deliveryFee = zone ? zone.feeKyats : 0;
  // Promo discount comes off the items subtotal only — the delivery
  // fee is unchanged (server enforces the same at checkout).
  const discount = appliedPromo?.discountAmount ?? 0;
  const total = subtotal - discount + deliveryFee;

  function handleZoneChange(value: string) {
    setZoneId(value);
    dispatch(setDeliveryZone(value));
    clearFieldError("deliveryZone");
  }

  /** Preview a code via /api/promo/validate. Returns the applied
   * state on success; on failure sets the Burmese error and returns
   * null. Stale responses (a newer request started meanwhile) are
   * dropped via promoRequestRef. */
  async function validatePromoCode(code: string, forSubtotal: number) {
    const requestId = ++promoRequestRef.current;
    const res = await fetch("/api/promo/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, subtotal: forSubtotal }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      code?: string;
      discountAmount?: number;
      error?: string;
    };
    if (requestId !== promoRequestRef.current) return null;
    if (!res.ok || typeof json.discountAmount !== "number") {
      setPromoError(
        json.error ?? "ပရိုမိုကုဒ် စစ်ဆေးခြင်း မအောင်မြင်ပါ။ ထပ်ကြိုးစားပေးပါ။",
      );
      return null;
    }
    setPromoError("");
    return {
      code: json.code ?? code,
      discountAmount: json.discountAmount,
      subtotal: forSubtotal,
    };
  }

  async function handleApplyPromo() {
    const code = promoInput.trim();
    if (!code || applyingPromo) return;
    setApplyingPromo(true);
    try {
      const applied = await validatePromoCode(code, subtotal);
      if (applied) {
        setAppliedPromo(applied);
        setPromoInput("");
      }
    } catch {
      setPromoError("ပရိုမိုကုဒ် စစ်ဆေးခြင်း မအောင်မြင်ပါ။ ထပ်ကြိုးစားပေးပါ။");
    } finally {
      setApplyingPromo(false);
    }
  }

  function handleRemovePromo() {
    promoRequestRef.current++;
    setAppliedPromo(null);
    setPromoError("");
  }

  // The cart can change while a code is applied (edit cart and come
  // back, quantity changes) — re-validate against the new subtotal
  // so the shown discount is never stale: update it, or clear the
  // code with the server's error (e.g. below the minimum now).
  useEffect(() => {
    if (!appliedPromo || placedOrderId) return;
    if (appliedPromo.subtotal === subtotal) return;
    let cancelled = false;
    (async () => {
      try {
        const applied = await validatePromoCode(appliedPromo.code, subtotal);
        if (cancelled) return;
        // validatePromoCode already set the error on failure.
        setAppliedPromo(applied);
      } catch {
        if (!cancelled) {
          setAppliedPromo(null);
          setPromoError(
            "ပရိုမိုကုဒ် စစ်ဆေးခြင်း မအောင်မြင်ပါ။ ထပ်ကြိုးစားပေးပါ။",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // validatePromoCode is re-created every render; the effect must
    // only run when the subtotal / applied code actually changes.
  }, [subtotal, appliedPromo, placedOrderId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    if (items.length === 0) {
      setError("ခြင်းတောင်းထဲတွင် ပစ္စည်း မရှိပါ။");
      return;
    }
    // noValidate on the form (below) lets Zod be the only validator —
    // the browser's own required checks would otherwise fire first and
    // the per-field messages would never show.
    setPlacing(true);
    try {
      // The proof screenshot is uploaded BEFORE the form validates:
      // the schema needs the real proofId (uuid), which only exists
      // after the upload. A failed validation leaves the uploaded
      // proof in `proofId` (unclaimed, owned by this account), so
      // fixing the form and resubmitting reuses it — no second upload.
      let currentProofId = proofId;
      if (needsProof && proofFile && !currentProofId) {
        const form = new FormData();
        form.append("file", proofFile);
        const upRes = await fetch("/api/upload-proof", {
          method: "POST",
          body: form,
        });
        const upJson = await upRes.json();
        if (!upRes.ok)
          throw new Error(
            upJson.error ??
              "ငွေလွှဲပြေစာ တင်ခြင်း မအောင်မြင်ပါ။ ထပ်ကြိုးစားပေးပါ။",
          );
        currentProofId = upJson.proofId as string;
        setProofId(currentProofId);
      }
      const parsed = checkoutSchema.safeParse({
        name,
        phone,
        deliveryAddress: address,
        deliveryZone: zoneId ?? "",
        paymentMethod,
        proofId: currentProofId,
      });
      if (!parsed.success) {
        const errs: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          errs[String(issue.path[0])] ??= issue.message;
        }
        setFieldErrors(errs);
        return;
      }
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The parsed values are used, not the raw state — the phone is
        // normalized (spaces/dashes stripped) by the schema.
        body: JSON.stringify({
          customerName: parsed.data.name,
          customerPhone: parsed.data.phone,
          deliveryAddress: parsed.data.deliveryAddress,
          deliveryZone: parsed.data.deliveryZone,
          paymentMethod: parsed.data.paymentMethod,
          paymentProofId: currentProofId ?? undefined,
          // Only the code is sent — the server computes the discount.
          promoCode: appliedPromo?.code,
          items: items.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        // The code stopped being valid between apply and submit
        // (expired, limit reached, …): clear the applied state so
        // the totals no longer promise a discount, and show the
        // server's Burmese error by the promo field as well as in
        // the usual error area / toast below.
        if (json.promoError) {
          promoRequestRef.current++;
          setAppliedPromo(null);
          setPromoError(
            json.error ?? "ပရိုမိုကုဒ် အသုံးပြု၍ မရတော့ပါ။",
          );
        }
        throw new Error(
          json.error ?? "အော်ဒါတင်ခြင်း မအောင်မြင်ပါ။ ထပ်ကြိုးစားပေးပါ။",
        );
      }
      // Order placed — the saved draft has done its job.
      try {
        window.localStorage.removeItem(CHECKOUT_DRAFT_KEY);
      } catch {
        // Blocked storage — nothing to clear.
      }
      dispatch(clearCart());
      await queryClient.invalidateQueries({ queryKey: ["my-orders", session?.user?.id] });
      dispatch(showToast(t("checkout.placedTitle")));
      setPlacedOrderId(json.order.id as string);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "အော်ဒါတင်ခြင်း မအောင်မြင်ပါ။ ထပ်ကြိုးစားပေးပါ။";
      setError(message);
      // The proof-upload throw above lands here too, so a failed
      // screenshot upload gets the same toast (not a silent failure).
      dispatch(showErrorToast(message));
    } finally {
      setPlacing(false);
    }
  }

  // First paint must match the server's empty state (see mounted above).
  if (!mounted) return <CheckoutLoading />;
  // While the session loads, or for a guest on the way to /login, show
  // a neutral loading state — never the form.
  if (sessionPending || !session?.user) {
    return (
      <CheckoutLoading />
    );
  }

  if (placedOrderId) {
    return (
      <div className="py-8 text-center">
        <h1 className="font-serif text-2xl font-semibold">
          {t("checkout.placedTitle")}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {t("checkout.placedBodyA")}
          <strong>{t("checkout.placedPending")}</strong>
          {t("checkout.placedBodyB")}
        </p>
        <p className="mt-4 text-sm text-muted-foreground">
          {t("checkout.orderId")}{" "}
          <span className="font-mono">{placedOrderId}</span>
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          <Button asChild className="w-full sm:w-auto">
            <Link href="/orders">{t("checkout.viewOrders")}</Link>
          </Button>
          <Button asChild variant="secondary" className="w-full sm:w-auto">
            <Link href="/">{t("common.continueShopping")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return <EmptyCart />;
  }

  return (
    <div>
      <h1 className="mb-4 font-serif text-2xl font-semibold">{t("checkout.title")}</h1>
      {/* Delivery areas / fee / time, before any money moves. */}
      <div className="mb-4">
        <DeliveryInfo />
      </div>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Order summary — visible BEFORE the payment method is chosen:
            every item with its thumbnail, name, size/color, quantity
            and price, plus the delivery zone + fee and the total. The
            summary reads the live cart, so editing the cart and coming
            back updates it (and the total) automatically. */}
        <section
          aria-label={t("checkout.orderSummary")}
          className="rounded border border-ink/10 bg-surface p-4"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg font-semibold">
              {t("checkout.orderSummary")}
            </h2>
            <Link href="/cart" className="text-sm font-bold underline">
              {t("checkout.editCart")}
            </Link>
          </div>
          <ul className="space-y-3">
            {items.map((item, index) => (
              <li key={item.variantId} className="flex items-center gap-3">
                <div
                  className={`flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded font-display text-xl font-extrabold text-ink/40 ${pastels[index % pastels.length]}`}
                >
                  {item.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      loading="lazy"
                      decoding="async"
                      src={item.imageUrl}
                      alt={item.productName}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    item.productName.charAt(0)
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{item.productName}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("checkout.eachQty", {
                      size: item.size,
                      color: item.color,
                      price: formatKs(item.price),
                      quantity: item.quantity,
                    })}
                  </p>
                </div>
                <p className="shrink-0 font-display font-extrabold">
                  {formatKs(item.price * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
          {/* The delivery zone lives here because the fee and total
              below depend on it. The choice is kept in the cart state,
              so the cart page shows the same zone. */}
          <div className="mt-4 border-t border-ink/10 pt-3">
            <DeliveryZoneSelect value={zoneId} onChange={handleZoneChange} />
            {fieldErrors.deliveryZone && (
              <p className="mt-1 text-xs font-bold text-destructive">
                {fieldErrors.deliveryZone}
              </p>
            )}
          </div>
          {/* Promo code: type a code and Apply — the server previews
              the discount; checkout re-validates it for real. The
              discount is off the items subtotal only, the delivery
              fee never changes. */}
          <div className="mt-4 border-t border-ink/10 pt-3">
            {appliedPromo ? (
              <p className="mb-1 text-sm font-medium">{t("promo.label")}</p>
            ) : (
              <label htmlFor="checkout-promo" className="mb-1 block text-sm font-medium">
                {t("promo.label")}
              </label>
            )}
            {appliedPromo ? (
              <div className="flex min-h-11 flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-soft px-3 py-1.5 text-sm font-bold text-brand-deep">
                  {appliedPromo.code}
                </span>
                <span className="text-sm font-bold">{t("promo.applied")}</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleRemovePromo}
                  className="ml-auto"
                >
                  {t("promo.remove")}
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  id="checkout-promo"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value);
                    if (promoError) setPromoError("");
                  }}
                  onKeyDown={(e) => {
                    // Enter in the promo field applies the code —
                    // it must not submit the whole order form.
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleApplyPromo();
                    }
                  }}
                  placeholder={t("promo.placeholder")}
                  autoCapitalize="characters"
                  autoCorrect="off"
                  className="min-w-0 flex-1"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => void handleApplyPromo()}
                  disabled={applyingPromo || promoInput.trim() === ""}
                  className="shrink-0"
                >
                  {applyingPromo ? t("promo.checking") : t("promo.apply")}
                </Button>
              </div>
            )}
            {promoError && (
              <p className="mt-1 text-xs font-bold text-destructive">
                {promoError}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {t("promo.note")}
            </p>
          </div>
          <div className="mt-3 space-y-1 text-sm">
            <p className="flex justify-between">
              <span>{t("checkout.items", { count: items.length })}</span>
              <span>{formatKs(subtotal)}</span>
            </p>
            {appliedPromo && discount > 0 && (
              <p className="flex justify-between font-bold text-brand-deep">
                <span>{t("promo.line", { code: appliedPromo.code })}</span>
                <span>−{formatKs(discount)}</span>
              </p>
            )}
            <p className="flex justify-between">
              <span>{t("summary.delivery")}</span>
              <span>
                {zone
                  ? formatKs(deliveryFee)
                  : isOtherArea
                    ? t("summary.undeliverable")
                    : t("summary.pickArea")}
              </span>
            </p>
            <p className="flex justify-between border-t border-ink/10 pt-2 font-bold">
              <span>{t("summary.total")}</span>
              <span>
                {deliverable
                  ? formatKs(total)
                  : t("checkout.totalNoFee", {
                      amount: formatKs(subtotal - discount),
                    })}
              </span>
            </p>
          </div>
          {isOtherArea && (
            <p className="mt-2 text-sm font-bold text-destructive">
              {t("zone.undeliverable")}
            </p>
          )}
        </section>
        <div>
          <label htmlFor="checkout-name" className="mb-1 block text-sm font-medium">{t("checkout.name")}</label>
          <Input
            id="checkout-name"
            autoComplete="name"
            value={name}
            onChange={(e) => {
              draftDirtyRef.current = true;
              setName(e.target.value);
              clearFieldError("name");
            }}
          />
          {fieldErrors.name && (
            <p className="mt-1 text-xs font-bold text-destructive">
              {fieldErrors.name}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="checkout-phone" className="mb-1 block text-sm font-medium">{t("checkout.phone")}</label>
          <Input
            id="checkout-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              draftDirtyRef.current = true;
              setPhone(e.target.value);
              clearFieldError("phone");
            }}
            inputMode="tel"
            placeholder="09-..."
          />
          {fieldErrors.phone && (
            <p className="mt-1 text-xs font-bold text-destructive">
              {fieldErrors.phone}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="checkout-address" className="mb-1 block text-sm font-medium">
            {t("checkout.address")}
          </label>
          <textarea
            id="checkout-address"
            autoComplete="street-address"
            value={address}
            onChange={(e) => {
              draftDirtyRef.current = true;
              setAddress(e.target.value);
              clearFieldError("deliveryAddress");
            }}
            rows={3}
            placeholder={t("checkout.addressPlaceholder")}
            className="w-full rounded border border-ink/15 bg-surface px-3 py-2"
          />
          {fieldErrors.deliveryAddress && (
            <p className="mt-1 text-xs font-bold text-destructive">
              {fieldErrors.deliveryAddress}
            </p>
          )}
        </div>
        {/* The payment method is hidden for an undeliverable area —
            the order cannot be placed and no transfer instructions are
            shown there. The method radios come after the order summary
            so the buyer reviews the order first. */}
        {!isOtherArea && (
          <div>
            <p className="mb-2 text-sm font-medium">{t("checkout.paymentMethod")}</p>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((m) => (
              <label
                key={m}
                className={`flex min-h-10 items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors ${
                  !AVAILABLE_PAYMENT_METHODS.includes(m) ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                } ${
                  paymentMethod === m
                    ? "border-ink bg-ink font-bold text-cream"
                    : "border-ink/15 bg-surface hover:border-ink"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === m}
                  disabled={!AVAILABLE_PAYMENT_METHODS.includes(m)}
                  onChange={() => {
                    draftDirtyRef.current = true;
                    setPaymentMethod(m);
                  }}
                  className="sr-only"
                />
                {t(`pay.${m}`)}{!AVAILABLE_PAYMENT_METHODS.includes(m) && t("checkout.comingSoon")}
              </label>
            ))}
          </div>
          {!needsProof && (
            <p className="mt-2 text-sm text-muted-foreground">
              {t("checkout.codNote")}
            </p>
          )}
          </div>
        )}
        {needsProof && deliverable && (
          <div>
            {/* The transfer steps, in order, before the buyer transfers:
                amount + recipient + screenshot step + verification time
                + refund rule (confirmed 2026-12-05: proof verified
                within 1 hour of upload, full refund if undeliverable).
                The amount includes the delivery fee, because the buyer
                sees the fee-inclusive total in the summary above first. */}
            <PrepaidPaymentExplainer
              method={paymentMethod as "kbzpay" | "wavepay"}
              total={total}
            />
            <label htmlFor="checkout-proof" className="mb-1 block text-sm font-medium">
              {t("checkout.proofLabel")}
            </label>
            <input
              id="checkout-proof"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                setProofFile(e.target.files?.[0] ?? null);
                // A new file needs a new upload — the old proofId
                // belongs to the previous screenshot.
                setProofId(null);
                clearFieldError("proofId");
              }}
              className="w-full rounded border border-ink/15 bg-surface px-3 py-2"
            />
            {fieldErrors.proofId && (
              <p className="mt-1 text-xs font-bold text-destructive">
                {fieldErrors.proofId}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {t("checkout.proofHint")}
            </p>
          </div>
        )}
        {needsProof && !deliverable && (
          <p className="text-sm text-muted-foreground">
            {t("checkout.proofAfterZone")}
          </p>
        )}
        {error && <p className="text-sm font-bold text-destructive">{error}</p>}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={placing || !deliverable}
        >
          {placing
            ? t("checkout.placing")
            : deliverable
              ? t("checkout.placeOrder", { total: formatKs(total) })
              : isOtherArea
                ? t("checkout.notDeliverable")
                : t("checkout.chooseArea")}
        </Button>
      </form>
    </div>
  );
}
