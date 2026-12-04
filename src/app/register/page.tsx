"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { signUp } from "@/lib/auth-client";
import { registerSchema } from "@/lib/auth-schema";
import { showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function RegisterPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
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
    const parsed = registerSchema.safeParse({ name, email, phone, password });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        errs[String(issue.path[0])] ??= issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    // The parsed values are used, not the raw state — email is trimmed
    // and the phone is normalized (spaces/dashes stripped) by the schema.
    const { error } = await signUp.email(parsed.data);
    setLoading(false);
    if (error) {
      const message = error.message ?? "Registration failed";
      setError(message);
      dispatch(showToast(message));
      return;
    }
    dispatch(showToast("Account created"));
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]">Register</h1>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="register-name" className="mb-1 block text-sm font-medium">Name</label>
          <Input
            id="register-name"
            value={name}
            onChange={(e) => {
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
          <label htmlFor="register-email" className="mb-1 block text-sm font-medium">Email</label>
          <Input
            id="register-email"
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
          <label htmlFor="register-phone" className="mb-1 block text-sm font-medium">
            Phone (optional)
          </label>
          <Input
            id="register-phone"
            value={phone}
            onChange={(e) => {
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
          <label htmlFor="register-password" className="mb-1 block text-sm font-medium">Password</label>
          <Input
            id="register-password"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearFieldError("password");
            }}
            minLength={8}
          />
          {fieldErrors.password && (
            <p className="mt-1 text-xs font-bold text-destructive">
              {fieldErrors.password}
            </p>
          )}
        </div>
        {error && <p className="text-sm font-bold text-destructive">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading ? "Creating account…" : "Register"}
        </Button>
      </form>
      <p className="mt-4 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
