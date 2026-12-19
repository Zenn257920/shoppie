"use client";

import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { ShieldCheck, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Admin → Staff (2026-12-19). Staff can verify payment proofs and
 * update order/delivery status (Admin → Orders) — nothing else:
 * no products, prices, promo codes, reviews or user management,
 * enforced server-side on every admin API.
 *
 * Make someone staff: they register a normal shop account first,
 * then the admin enters their email here (or flips the toggle in
 * the list). Revoking takes effect on their next request.
 */

interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isAdmin: boolean;
  isStaff: boolean;
  createdAt: string;
}

export function StaffAdmin() {
  const dispatch = useDispatch();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/users");
      if (!res.ok) throw new Error("load failed");
      const data = (await res.json()) as { users: AdminUser[] };
      setUsers(data.users);
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStaff(
    target: { email?: string; userId?: string },
    isStaff: boolean,
    label: string,
  ) {
    setBusy(label);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...target, isStaff }),
      });
      const data = (await res.json()) as {
        user?: { email: string };
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Could not update staff");
      dispatch(
        showToast(
          isStaff
            ? `${data.user?.email ?? "Account"} is now staff — they can verify proofs and update order status.`
            : `${data.user?.email ?? "Account"} is no longer staff.`,
        ),
      );
      setEmail("");
      await load();
    } catch (e) {
      dispatch(
        showErrorToast(
          e instanceof Error ? e.message : "Could not update staff",
        ),
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <p className="mb-4 max-w-prose text-sm font-bold text-ink/80">
        Staff can open Admin → Orders, view payment proofs, and update
        order / delivery status. They cannot change products, prices,
        promo codes or reviews, and cannot manage users. The person
        must register a normal shop account first.
      </p>

      <form
        className="mb-6 flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const value = email.trim();
          if (value) void setStaff({ email: value }, true, "add");
        }}
      >
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Staff member's account email"
          aria-label="Staff member's account email"
          className="w-full max-w-sm rounded-full bg-white"
        />
        <Button type="submit" size="sm" disabled={busy !== null || !email.trim()}>
          {busy === "add" ? "Adding…" : "Make staff"}
        </Button>
      </form>

      {loadError ? (
        <p className="text-sm font-bold text-destructive">
          Could not load accounts.
        </p>
      ) : users === null ? (
        <div className="grid gap-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : (
        <ul className="grid gap-2">
          {users.map((u) => (
            <li
              key={u.id}
              className="flex flex-wrap items-center gap-3 rounded-[14px] border border-ink/10 bg-white px-4 py-3"
            >
              {u.isAdmin || u.isStaff ? (
                <ShieldCheck className="size-5 shrink-0 text-brand" aria-hidden />
              ) : (
                <UserRound className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-extrabold">
                  {u.name}
                </span>
                <span className="block truncate text-[13px] font-bold text-muted-foreground">
                  {u.email}
                  {u.phone ? ` · ${u.phone}` : ""}
                </span>
              </span>
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-[12px] font-extrabold",
                  u.isAdmin
                    ? "bg-ink text-cream"
                    : u.isStaff
                      ? "bg-brand-soft text-brand-deep"
                      : "bg-ink/5 text-ink-soft",
                )}
              >
                {u.isAdmin ? "Admin" : u.isStaff ? "Staff" : "Customer"}
              </span>
              {!u.isAdmin && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy !== null}
                  onClick={() =>
                    void setStaff({ userId: u.id }, !u.isStaff, u.id)
                  }
                >
                  {busy === u.id
                    ? "Saving…"
                    : u.isStaff
                      ? "Remove staff"
                      : "Make staff"}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
