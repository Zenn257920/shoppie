"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { formatKs } from "@/lib/utils";
import { promoCodeCreateSchema } from "@/lib/promo-schema";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** One promo code row, serialised by the server page (dates as ISO). */
export interface PromoCodeListItem {
  id: string;
  code: string;
  discountType: string;
  discountValue: number;
  minOrderAmount: number | null;
  active: boolean;
  expiresAt: string | null;
  usageLimit: number | null;
  usedCount: number;
  createdAt: string;
}

function discountLabel(code: PromoCodeListItem): string {
  return code.discountType === "percent"
    ? `${code.discountValue}% off items`
    : `${formatKs(code.discountValue)} off items`;
}

/** "" → null, otherwise the typed whole number (NaN if not a number —
 * the shared schema then reports it). */
function optionalNumber(value: string): number | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : Number(trimmed);
}

/**
 * Admin promo codes (batch 2): create form + list with
 * activate/deactivate and delete. Styled like the other admin pages
 * (DESIGN.md §13/§22: white 20px cards, Baloo 2 headings, pill
 * buttons). The form validates with the same Zod schema the API
 * uses; every change goes through the admin API, then the server
 * page is refreshed so the list shows the stored rows.
 *
 * Policy reminder shown to the admin: the discount applies to the
 * items subtotal only — the delivery fee is never discounted — and
 * never exceeds the subtotal.
 */
export function PromoCodesAdmin({ codes }: { codes: PromoCodeListItem[] }) {
  const router = useRouter();
  const dispatch = useDispatch();

  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderAmount, setMinOrderAmount] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [active, setActive] = useState(true);
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    if (discountValue.trim() === "") {
      setFormError("Discount value is required");
      return;
    }
    const payload = {
      code,
      discountType,
      discountValue: Number(discountValue),
      minOrderAmount: optionalNumber(minOrderAmount),
      usageLimit: optionalNumber(usageLimit),
      expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      active,
    };
    const parsed = promoCodeCreateSchema.safeParse(payload);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Invalid promo code data");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/admin/promo-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not create the promo code");
      dispatch(showToast(`Created promo code "${parsed.data.code}"`));
      setCode("");
      setDiscountValue("");
      setMinOrderAmount("");
      setUsageLimit("");
      setExpiresAt("");
      setActive(true);
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not create the promo code";
      setFormError(message);
      dispatch(showErrorToast(message));
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(item: PromoCodeListItem) {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/promo-codes/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !item.active }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Update failed");
      dispatch(
        showToast(
          item.active
            ? `Deactivated "${item.code}"`
            : `Activated "${item.code}"`,
        ),
      );
      router.refresh();
    } catch (err) {
      dispatch(
        showErrorToast(err instanceof Error ? err.message : "Update failed"),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function deleteCode(item: PromoCodeListItem) {
    // Two-click delete, same as admin products: first click arms the
    // button, second click deletes.
    if (confirmDeleteId !== item.id) {
      setConfirmDeleteId(item.id);
      return;
    }
    setConfirmDeleteId(null);
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/admin/promo-codes/${item.id}`, {
        method: "DELETE",
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Delete failed");
      dispatch(showToast(`Deleted promo code "${item.code}"`));
      router.refresh();
    } catch (err) {
      dispatch(
        showErrorToast(err instanceof Error ? err.message : "Delete failed"),
      );
    } finally {
      setBusyId(null);
    }
  }

  const now = Date.now();

  return (
    <div>
      <section className="mb-6 rounded-[20px] border border-ink/10 bg-white p-4 sm:p-6">
        <h2 className="font-display text-xl font-extrabold tracking-[-0.02em]">
          Create a promo code
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The discount applies to the items subtotal only — the delivery
          fee is never discounted — and never exceeds the subtotal.
        </p>
        <form onSubmit={handleCreate} noValidate className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="promo-code" className="mb-1 block text-sm font-medium">
                Code
              </label>
              <Input
                id="promo-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g. WELCOME10"
                autoCapitalize="characters"
                autoCorrect="off"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                3–32 characters: letters, numbers, - and _. Stored uppercase;
                cannot be changed later.
              </p>
            </div>
            <div>
              <label htmlFor="promo-type" className="mb-1 block text-sm font-medium">
                Discount type
              </label>
              <Select
                value={discountType}
                onValueChange={(value) =>
                  setDiscountType(value as "percent" | "fixed")
                }
              >
                <SelectTrigger id="promo-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">Percent (%)</SelectItem>
                  <SelectItem value="fixed">Fixed amount (Ks)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="promo-value" className="mb-1 block text-sm font-medium">
                {discountType === "percent" ? "Percent off" : "Amount off (Ks)"}
              </label>
              <Input
                id="promo-value"
                type="number"
                inputMode="numeric"
                min={1}
                max={discountType === "percent" ? 100 : undefined}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                placeholder={discountType === "percent" ? "e.g. 10" : "e.g. 5000"}
              />
            </div>
            <div>
              <label htmlFor="promo-min" className="mb-1 block text-sm font-medium">
                Minimum items subtotal (Ks, optional)
              </label>
              <Input
                id="promo-min"
                type="number"
                inputMode="numeric"
                min={1}
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                placeholder="No minimum"
              />
            </div>
            <div>
              <label htmlFor="promo-limit" className="mb-1 block text-sm font-medium">
                Usage limit (optional)
              </label>
              <Input
                id="promo-limit"
                type="number"
                inputMode="numeric"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                placeholder="Unlimited"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Maximum number of orders that can use this code.
              </p>
            </div>
            <div>
              <label htmlFor="promo-expiry" className="mb-1 block text-sm font-medium">
                Expires at (optional)
              </label>
              <input
                id="promo-expiry"
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="h-11 w-full rounded-full border border-input bg-white px-4 py-2 text-sm text-ink outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
              />
            </div>
          </div>
          <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="size-4 accent-ink"
            />
            Active (customers can use it right away)
          </label>
          {formError && (
            <p className="text-sm font-bold text-destructive">{formError}</p>
          )}
          <Button type="submit" disabled={creating}>
            {creating ? "Creating…" : "Create promo code"}
          </Button>
        </form>
      </section>

      {codes.length === 0 ? (
        <p className="text-muted-foreground">No promo codes yet.</p>
      ) : (
        <ul className="space-y-4">
          {codes.map((item) => {
            const expired =
              item.expiresAt !== null &&
              new Date(item.expiresAt).getTime() <= now;
            return (
              <li
                key={item.id}
                className="rounded-[20px] border border-ink/10 bg-white p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-lg font-extrabold tracking-[-0.02em]">
                    {item.code}
                  </p>
                  <Badge variant={item.active ? "accent" : "default"}>
                    {item.active ? "Active" : "Inactive"}
                  </Badge>
                  {expired && (
                    <Badge className="bg-strawberry text-destructive">
                      Expired
                    </Badge>
                  )}
                  <span className="font-bold">{discountLabel(item)}</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {item.minOrderAmount !== null
                    ? `Min. items subtotal ${formatKs(item.minOrderAmount)}`
                    : "No minimum order"}
                  {" · "}
                  {item.expiresAt
                    ? `Expires ${new Date(item.expiresAt).toLocaleString()}`
                    : "No expiry"}
                  {" · "}
                  {item.usageLimit !== null
                    ? `Used ${item.usedCount} / ${item.usageLimit}`
                    : `Used ${item.usedCount} (unlimited)`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={busyId === item.id}
                    onClick={() => toggleActive(item)}
                  >
                    {item.active ? "Deactivate" : "Activate"}
                  </Button>
                  {item.usedCount === 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busyId === item.id}
                      onClick={() => deleteCode(item)}
                      className="text-destructive hover:bg-strawberry/40"
                    >
                      {confirmDeleteId === item.id
                        ? "Confirm delete?"
                        : "Delete"}
                    </Button>
                  )}
                </div>
                {item.usedCount > 0 && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Already used — deactivate instead of deleting.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
