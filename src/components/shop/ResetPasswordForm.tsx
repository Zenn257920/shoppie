"use client";

import { useState } from "react";
import Link from "next/link";
import { resetPassword } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  if (invalidLink || !token) {
    return (
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
          This reset link is expired or already used
        </h1>
        <p className="mt-3 text-muted-foreground">
          Reset links work once and expire after 1 hour. Ask for a new
          one and try again.
        </p>
        <Link
          href="/forgot-password"
          className="mt-6 inline-block text-sm font-bold underline"
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!token) return; // unreachable — the form only renders with a token
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setSaving(true);
    const { error } = await resetPassword({ newPassword: password, token });
    setSaving(false);
    if (error) {
      setError(
        "This reset link is expired or already used. Request a new one.",
      );
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="text-center">
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
          Password changed
        </h1>
        <p className="mt-3 text-muted-foreground">
          You can now log in with your new password.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block text-sm font-bold underline"
        >
          Log in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
        Choose a new password
      </h1>
      <Input
        type="password"
        id="reset-password"
        placeholder="New password"
        aria-label="New password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="h-12 rounded-lg border-transparent bg-muted text-base"
      />
      <Input
        type="password"
        id="reset-password-confirm"
        placeholder="Confirm new password"
        aria-label="Confirm new password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        className="h-12 rounded-lg border-transparent bg-muted text-base"
      />
      {error && <p className="text-sm font-bold text-destructive">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={saving}>
        {saving ? "Saving…" : "Reset password"}
      </Button>
    </form>
  );
}
