"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { formatKs } from "@/lib/utils";
import { useSession } from "@/lib/auth-client";
import { useLanguage } from "@/lib/i18n";
import {
  OTHER_AREA_ID,
  getDeliveryZone,
} from "@/lib/delivery-zones";
import { pastels } from "@/components/shop/ProductCard";
import { DeliveryInfo } from "@/components/shop/DeliveryPaymentInfo";
import { DeliveryZoneSelect } from "@/components/shop/DeliveryZoneSelect";
import { Button } from "@/components/ui/button";
import CartLoading from "./loading";
import { AnimatePresence, motion } from "framer-motion";
import { EASE, SOFT_SPRING } from "@/components/shop/motion";
import {
  clearCart,
  removeFromCart,
  selectCartCount,
  selectCartItems,
  selectCartTotal,
  selectDeliveryZone,
  setDeliveryZone,
  setQuantity,
} from "@/store/cartSlice";

/**
 * Shopping cart (Redux client state).
 *
 * Layout (DESIGN.md §13): line items with thumbnails on the left,
 * summary card sticky on desktop. The quantity minus button is
 * disabled at 1 (so a slip can't empty the line by accident).
 */
/** The empty-cart state — also the first paint before the cart hydrates
 * (see the mounted gate below). */
function EmptyCart() {
  const { t } = useLanguage();
  return (
    <div className="py-16 text-center">
      <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-lemon text-ink">
        <ShoppingBag className="size-7" />
      </div>
      <h1 className="font-serif text-2xl font-semibold">
        {t("cart.emptyTitle")}
      </h1>
      <p className="mt-2 text-muted-foreground">{t("cart.emptyBody")}</p>
      <Button asChild className="mt-6">
        <Link href="/">{t("common.continueShopping")}</Link>
      </Button>
    </div>
  );
}

export default function CartPage() {
  const { t } = useLanguage();
  const items = useSelector(selectCartItems);
  const itemCount = useSelector(selectCartCount);
  const subtotal = useSelector(selectCartTotal);
  const zoneId = useSelector(selectDeliveryZone);
  const dispatch = useDispatch();
  const { data: session } = useSession();
  const checkoutHref = session?.user ? "/checkout" : "/login?next=/checkout";

  // The delivery fee comes from the picked zone (5,000 Ks per order,
  // never per item — see delivery-zones.ts). Nothing picked yet means
  // the fee is unknown: the summary says so and never shows "Free"
  // or "0 Ks". "Other area" is undeliverable, so checkout is blocked.
  const zone = getDeliveryZone(zoneId);
  const isOtherArea = zoneId === OTHER_AREA_ID;
  const deliveryFee = zone ? zone.feeKyats : 0;
  const total = subtotal + deliveryFee;

  // The cart lives in localStorage, which the server never sees — the
  // server always renders the empty state. Without this gate the client
  // renders the cart content during hydration and React logs a
  // hydration-mismatch error (seen in the mobile audit's console).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <CartLoading />;
  if (items.length === 0) {
    return <EmptyCart />;
  }

  return (
    <div>
      <h1 className="mb-1 font-serif text-2xl font-semibold">
        {t(itemCount === 1 ? "cart.titleOne" : "cart.titleMany", {
          count: itemCount,
        })}
      </h1>
      <p className="mb-6 text-sm text-muted-foreground">
        {t("cart.subtitle")}
      </p>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
          {items.map((item, index) => (
            <motion.li
              key={item.variantId}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -28 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="flex flex-wrap items-center gap-3 rounded border border-ink/10 bg-surface p-3 sm:flex-nowrap"
            >
              <div
                className={`flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded font-display text-2xl font-extrabold text-ink/40 ${pastels[index % pastels.length]}`}
              >
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  item.productName.charAt(0)
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{item.productName}</p>
                <p className="text-sm text-muted-foreground">
                  {t("cart.each", {
                    size: item.size,
                    color: item.color,
                    price: formatKs(item.price),
                  })}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    disabled={item.quantity <= 1}
                    aria-label={t("picker.decreaseQty")}
                    onClick={() =>
                      dispatch(
                        setQuantity({
                          variantId: item.variantId,
                          quantity: item.quantity - 1,
                        }),
                      )
                    }
                  >
                    <Minus />
                  </Button>
                  <motion.span
                    key={item.quantity}
                    initial={{ opacity: 0, y: 6, scale: 0.85 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={SOFT_SPRING}
                    className="w-6 text-center font-bold"
                  >
                    {item.quantity}
                  </motion.span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    aria-label={t("picker.increaseQty")}
                    onClick={() =>
                      dispatch(
                        setQuantity({
                          variantId: item.variantId,
                          quantity: item.quantity + 1,
                        }),
                      )
                    }
                  >
                    <Plus />
                  </Button>
                </div>
              </div>
              {/* Mobile: the price + Remove row spans the full width under
                  the thumbnail + name (no squeezed columns). Desktop: it
                  is the right-hand column, price above Remove. */}
              <div className="flex w-full items-center justify-between gap-2 sm:ml-auto sm:w-auto sm:flex-col sm:items-end sm:justify-center">
                <p className="font-display font-extrabold">
                  {formatKs(item.price * item.quantity)}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => dispatch(removeFromCart(item.variantId))}
                >
                  <Trash2 />
                  {t("cart.remove")}
                </Button>
              </div>
            </motion.li>
          ))}
          </AnimatePresence>
        </ul>

        <aside className="rounded border border-ink/10 bg-surface p-5 lg:sticky lg:top-24">
          <h2 className="font-serif text-lg font-semibold">
            {t("summary.title")}
          </h2>
          {/* Delivery area first — the fee and total below depend on it.
              The choice is kept in the cart state, so checkout picks it
              up (and vice versa). */}
          <div className="mt-3">
            <DeliveryZoneSelect
              value={zoneId}
              onChange={(v) => dispatch(setDeliveryZone(v))}
            />
          </div>
          <div className="mt-3 space-y-2 text-sm">
            <p className="flex justify-between">
              <span className="text-muted-foreground">
                {t(
                  itemCount === 1
                    ? "summary.subtotalOne"
                    : "summary.subtotalMany",
                  { count: itemCount },
                )}
              </span>
              <span className="font-bold">{formatKs(subtotal)}</span>
            </p>
            <p className="flex justify-between">
              <span className="text-muted-foreground">{t("summary.delivery")}</span>
              <span className="font-bold">
                {zone
                  ? formatKs(deliveryFee)
                  : isOtherArea
                    ? t("summary.undeliverable")
                    : t("summary.pickArea")}
              </span>
            </p>
            <p className="flex justify-between border-t border-ink/10 pt-3 text-base font-bold">
              <span>{t("summary.total")}</span>
              <span>{formatKs(total)}</span>
            </p>
            {!zone && !isOtherArea && (
              <p className="text-xs text-muted-foreground">
                {t("summary.feeNotIncluded")}
              </p>
            )}
          </div>
          {/* Delivery areas / fee / time, before the buyer heads to
              checkout — see DeliveryPaymentInfo (verification time and
              the refund rule confirmed 2026-12-05: proof verified
              within 1 hour of upload, full refund if undeliverable). */}
          <div className="mt-4">
            <DeliveryInfo />
          </div>
          {isOtherArea ? (
            <Button className="mt-5 w-full" size="lg" disabled>
              {t("cart.checkout")}
            </Button>
          ) : (
            <Button asChild className="mt-5 w-full" size="lg">
              <Link href={checkoutHref}>{t("cart.checkout")}</Link>
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            className="mt-2 w-full"
            onClick={() => dispatch(clearCart())}
          >
            {t("cart.clear")}
          </Button>
        </aside>
      </div>
      {/* Mobile: total + checkout always in reach (safe-area aware). */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink/10 bg-cream/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-3">
          <p className="min-w-0 flex-1 truncate font-display text-lg font-extrabold">{formatKs(total)}</p>
          {isOtherArea ? (
            <Button size="lg" disabled>{t("cart.checkout")}</Button>
          ) : (
            <Button asChild size="lg"><Link href={checkoutHref}>{t("cart.checkout")}</Link></Button>
          )}
        </div>
      </div>
      <div aria-hidden className="h-20 lg:hidden" />
    </div>
  );
}
