"use client";

import { useState } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
          Check your email
        </h1>
        <p className="mt-3 text-muted-foreground">
          If an account exists for this email, a reset link is on its
          way — it expires in 1 hour and can only be used once.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block text-sm font-bold underline"
        >
          Back to login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
        Forgot password?
      </h1>
      <p className="text-sm text-muted-foreground">
        Enter the email you signed up with and we will send you a link
        to choose a new password.
      </p>
      <Input
        type="email"
        id="forgot-email"
        placeholder="Email"
        aria-label="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="h-12 rounded-lg border-transparent bg-muted text-base"
      />
      <Button type="submit" size="lg" className="w-full" disabled={sending}>
        {sending ? "Sending…" : "Send reset link"}
      </Button>
      <p className="text-center">
        <Link href="/login" className="text-sm font-bold underline">
          Back to login
        </Link>
      </p>
    </form>
  );
}
