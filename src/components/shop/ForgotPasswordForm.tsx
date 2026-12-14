"use client";

import { useState } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/lib/i18n";

/**
 * Forgot password — ask for the account email, send the reset link.
 *
 * The confirmation is ALWAYS the same sentence, whether or not the
 * email has an account (Better Auth also answers unknown emails with
 * the same success message — see src/lib/auth.ts). An address can
 * never be probed for an account here. The link is valid 1 hour and
 * single-use.
 */
export function ForgotPasswordForm() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      await requestPasswordReset({
        email: email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      });
    } catch {
      // Deliberately ignored: the message below is the same either
      // way, so a failure must not leak whether the email exists.
    } finally {
      setSending(false);
      setSent(true);
    }
  }

  if (sent) {
    return (
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
          {t("forgot.sentTitle")}
        </h1>
        <p className="mt-3 text-muted-foreground">{t("forgot.sentBody")}</p>
        <Link
          href="/login"
          className="mt-6 inline-block text-sm font-bold underline"
        >
          {t("auth.backToLogin")}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
        {t("forgot.title")}
      </h1>
      <p className="text-sm text-muted-foreground">{t("forgot.body")}</p>
      <Input
        type="email"
        id="forgot-email"
        placeholder={t("auth.email")}
        aria-label={t("auth.email")}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="h-12 rounded-lg border-transparent bg-muted text-base"
      />
      <Button type="submit" size="lg" className="w-full" disabled={sending}>
        {sending ? t("forgot.sending") : t("forgot.send")}
      </Button>
      <p className="text-center">
        <Link href="/login" className="text-sm font-bold underline">
          {t("auth.backToLogin")}
        </Link>
      </p>
    </form>
  );
}
