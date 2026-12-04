"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { signIn } from "@/lib/auth-client";
import { loginSchema } from "@/lib/auth-schema";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  /** Per-field errors from the Zod schema — same pattern as the admin
   * ProductFormFields (small text-destructive under the field, cleared
   * when the field is edited). */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function clearFieldError(key: string) {
    setFieldErrors((errs) => {
      if (!(key in errs)) return errs;
      const next = { ...errs };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    // noValidate on the form (below) lets Zod be the only validator —
    // the browser's own required / email checks would otherwise fire
    // first and the per-field messages would never show.
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errs[String(issue.path[0])] ??= issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    const { error } = await signIn.email(parsed.data);
    setLoading(false);
    if (error) {
      const message = error.message ?? "Login failed";
      setError(message);
      dispatch(showErrorToast(message));
      return;
    }
    dispatch(showToast("Logged in"));
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">Log in</h1>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1 block text-sm font-medium">Email</label>
          <Input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError("email");
            }}
          />
          {fieldErrors.email && (
            <p className="mt-1 text-xs font-bold text-destructive">
              {fieldErrors.email}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1 block text-sm font-medium">Password</label>
          <Input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearFieldError("password");
            }}
          />
          {fieldErrors.password && (
            <p className="mt-1 text-xs font-bold text-destructive">
              {fieldErrors.password}
            </p>
          )}
        </div>
        {error && <p className="text-sm font-bold text-destructive">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Logging in…" : "Log in"}
        </Button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground">
        No account yet?{" "}
        <Link href="/register" className="underline">
          Register
        </Link>
      </p>
    </div>
  );
}
