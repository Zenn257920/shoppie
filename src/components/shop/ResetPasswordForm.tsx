"use client";

import { useState } from "react";
import Link from "next/link";
import { resetPassword } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n";

/**
 * Reset password — the page Better Auth's reset link lands on
 * (/reset-password?token=…). The token comes from the link only; it
 * is never logged. A token that is expired or already used arrives
 * as ?error=INVALID_TOKEN and shows the expired message instead of
 * the form.
 */
export function ResetPasswordForm({
  token,
  invalidLink,
}: {
  token: string | null;
  invalidLink: boolean;
}) {
  const { t } = useLanguage();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  if (invalidLink || !token) {
    return (
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
          {t("reset.expiredTitle")}
        </h1>
        <p className="mt-3 text-muted-foreground">{t("reset.expiredBody")}</p>
        <Link
          href="/forgot-password"
          className="mt-6 inline-block text-sm font-bold underline"
        >
          {t("reset.requestNew")}
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!token) return; // unreachable — the form only renders with a token
    if (password.length < 8) {
      setError(t("reset.tooShort"));
      return;
    }
    if (password !== confirm) {
      setError(t("reset.mismatch"));
      return;
    }
    setSaving(true);
    const { error } = await resetPassword({ newPassword: password, token });
    setSaving(false);
    if (error) {
      setError(t("reset.expiredError"));
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
          {t("reset.doneTitle")}
        </h1>
        <p className="mt-3 text-muted-foreground">{t("reset.doneBody")}</p>
        <Link
          href="/login"
          className="mt-6 inline-block text-sm font-bold underline"
        >
          {t("auth.logIn")}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
        {t("reset.title")}
      </h1>
      <Input
        type="password"
        id="reset-password"
        placeholder={t("reset.newPassword")}
        aria-label={t("reset.newPassword")}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="h-12 rounded-lg border-transparent bg-muted text-base"
      />
      <Input
        type="password"
        id="reset-password-confirm"
        placeholder={t("reset.confirmPassword")}
        aria-label={t("reset.confirmPassword")}
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        className="h-12 rounded-lg border-transparent bg-muted text-base"
      />
      {error && <p className="text-sm font-bold text-destructive">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={saving}>
        {saving ? t("reset.saving") : t("reset.save")}
      </Button>
    </form>
  );
}
