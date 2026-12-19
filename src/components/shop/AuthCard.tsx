"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Eye, EyeOff, Lock, Mail, Phone, User, type LucideIcon } from "lucide-react";
import { useDispatch } from "react-redux";
import { signIn, signUp } from "@/lib/auth-client";
import { loginSchema, registerSchema } from "@/lib/auth-schema";
import { showErrorToast, showToast } from "@/store/uiSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useLanguage, type TranslationKey } from "@/lib/i18n";

export type AuthMode = "login" | "register";

/**
 * AuthCard — the shared login / register card, rebuilt 2026-12-04 from the
 * "Login + Register Form with Animation" video (Code By Gaurav), restyled in
 * Shoppie tokens: white card on cream, ink sliding panel, pill buttons,
 * Baloo 2 headings. The video's blue #7494ec and grey gradient are NOT used.
 *
 * How it works (desktop): one 850×550 card, radius 30px. The form takes one
 * half, the ink panel the other (register: form left / panel right; login:
 * swapped). The panel is a 300%-wide ink shape with a 150px radius, so its
 * inner edge is one big soft curve facing the form. Toggling swaps the
 * route with router.replace, so the card remounts and the panel sweeps in
 * from the opposite side (0.9s — the video used 1.8s, too slow for a shop)
 * while the incoming form slides in with a delay. The switch is the outline
 * button INSIDE the panel — no tabs, no flip, and NO social login buttons.
 *
 * Mobile: the panel becomes a compact ink banner on top with its toggle
 * button, the form stacks below. Fits 320px with zero overflow.
 *
 * Non-password field values survive a mode toggle in `formCache` (the
 * toggle remounts this component via router.replace). Passwords are never
 * cached. Validation, toasts, loading states and the Better Auth calls are
 * unchanged from the old separate forms.
 */

/** Non-password values kept across a mode toggle (remount). */
const formCache: {
  login?: { email: string };
  register?: { name: string; email: string; phone: string };
} = {};

/** Panel text per mode — the video's own words, as dictionary keys
 * so the panel follows the EN/မြန်မာ toggle. */
const PANEL: Record<
  AuthMode,
  { heading: TranslationKey; text: TranslationKey; button: TranslationKey }
> = {
  register: {
    heading: "auth.panelWelcomeBack",
    text: "auth.panelHaveAccount",
    button: "auth.panelLoginButton",
  },
  login: {
    heading: "auth.panelHello",
    text: "auth.panelNoAccount",
    button: "auth.panelRegisterButton",
  },
};

/** Left edge of the 300%-wide panel shape: register → panel on the right,
 * login → panel on the left. */
const SHAPE_LEFT: Record<AuthMode, string> = {
  register: "50%",
  login: "-250%",
};

const EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];
/** Panel sweep duration (s). The video used 1.8s; 0.9s feels right here. */
const SWEEP_SECONDS = 0.9;

/** One field: placeholder-only (aria-label for screen readers), boxed
 * light-cream fill, radius 8px like the video, lucide icon at the right.
 * Each field also carries a matching `id` (kept from Kaung's 2026-12-04
 * htmlFor pass on the old forms) so a label could target it.
 *
 * Password fields pass `passwordToggle`: the right-side icon becomes
 * an eye button (Eye/EyeOff) that toggles password ↔ text. It is a
 * real button (type="button", never submits) with a changing
 * aria-label, in the exact spot and size of the static icon, so the
 * layout does not shift when toggling. */
function AuthField({
  icon: Icon,
  error,
  passwordToggle,
  ...props
}: React.ComponentProps<typeof Input> & {
  icon: LucideIcon;
  error?: string;
  passwordToggle?: boolean;
}) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  const type = passwordToggle ? (visible ? "text" : "password") : props.type;
  return (
    <div>
      <div className="relative">
        <Input
          {...props}
          type={type}
          className="h-12 rounded-lg border-transparent bg-muted pr-11 text-base"
        />
        {passwordToggle ? (
          <button
            type="button"
            aria-label={visible ? t("auth.hidePassword") : t("auth.showPassword")}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
          >
            {visible ? (
              <EyeOff aria-hidden className="size-5" />
            ) : (
              <Eye aria-hidden className="size-5" />
            )}
          </button>
        ) : (
          <Icon
            aria-hidden
            className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
          />
        )}
      </div>
      {error && (
        <p className="mt-1 text-xs font-bold text-destructive">{error}</p>
      )}
    </div>
  );
}

function LoginForm({ next }: { next?: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  const dispatch = useDispatch();
  const [email, setEmail] = useState(() => formCache.login?.email ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  /** Per-field errors from the Zod schema — small text-destructive under
   * the field, cleared when the field is edited. */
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

    // noValidate on the form (below) lets Zod be the only validator.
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
    if (error) {
      // Better Auth returns one generic INVALID_EMAIL_OR_PASSWORD.
      // Ask the rate-limited login-check endpoint which one it was
      // so the message can say wrong email vs wrong password
      // (Kaung, 2026-12-19). Any other error (rate limit, server)
      // keeps the generic message.
      let message = t("auth.loginFailed");
      if (error.code === "INVALID_EMAIL_OR_PASSWORD") {
        const exists = await fetch("/api/auth/login-check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: parsed.data.email }),
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) =>
            data && typeof data.exists === "boolean" ? data.exists : null,
          )
          .catch(() => null);
        if (exists === true) message = t("auth.wrongPassword");
        else if (exists === false) message = t("auth.wrongEmail");
      }
      setLoading(false);
      setError(message);
      dispatch(showErrorToast(message));
      return;
    }
    setLoading(false);
    dispatch(showToast(t("toast.loggedIn")));
    router.push(next ?? "/");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <AuthField
        icon={Mail}
        type="email"
        id="login-email"
        placeholder={t("auth.email")}
        aria-label={t("auth.email")}
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          formCache.login = { email: e.target.value };
          clearFieldError("email");
        }}
        error={fieldErrors.email}
      />
      <AuthField
        icon={Lock}
        type="password"
        passwordToggle
        id="login-password"
        placeholder={t("auth.password")}
        aria-label={t("auth.password")}
        value={password}
        onChange={(e) => {
          setPassword(e.target.value);
          clearFieldError("password");
        }}
        error={fieldErrors.password}
      />
      <p className="text-right">
        <Link href="/forgot-password" className="text-sm font-bold underline">
          {t("auth.forgotPassword")}
        </Link>
      </p>
      {error && <p className="text-sm font-bold text-destructive">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? t("auth.loggingIn") : t("auth.logIn")}
      </Button>
    </form>
  );
}

function RegisterForm({ next }: { next?: string }) {
  const { t } = useLanguage();
  const router = useRouter();
  const dispatch = useDispatch();
  const [name, setName] = useState(() => formCache.register?.name ?? "");
  const [email, setEmail] = useState(() => formCache.register?.email ?? "");
  const [phone, setPhone] = useState(() => formCache.register?.phone ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  /** Per-field errors from the Zod schema — small text-destructive under
   * the field, cleared when the field is edited. */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  function clearFieldError(key: string) {
    setFieldErrors((errs) => {
      if (!(key in errs)) return errs;
      const next = { ...errs };
      delete next[key];
      return next;
    });
  }

  function saveCache(next: { name: string; email: string; phone: string }) {
    formCache.register = next;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    // noValidate on the form (below) lets Zod be the only validator.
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
      const message = error.message ?? t("auth.registrationFailed");
      setError(message);
      dispatch(showErrorToast(message));
      return;
    }
    dispatch(showToast(t("toast.accountCreated")));
    router.push(next ?? "/");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <AuthField
        icon={User}
        id="register-name"
        placeholder={t("auth.name")}
        aria-label={t("auth.name")}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          saveCache({ name: e.target.value, email, phone });
          clearFieldError("name");
        }}
        error={fieldErrors.name}
      />
      <AuthField
        icon={Mail}
        type="email"
        id="register-email"
        placeholder={t("auth.email")}
        aria-label={t("auth.email")}
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          saveCache({ name, email: e.target.value, phone });
          clearFieldError("email");
        }}
        error={fieldErrors.email}
      />
      <AuthField
        icon={Phone}
        id="register-phone"
        placeholder={t("auth.phoneOptional")}
        aria-label={t("auth.phoneOptional")}
        value={phone}
        inputMode="tel"
        onChange={(e) => {
          setPhone(e.target.value);
          saveCache({ name, email, phone: e.target.value });
          clearFieldError("phone");
        }}
        error={fieldErrors.phone}
      />
      <AuthField
        icon={Lock}
        type="password"
        passwordToggle
        id="register-password"
        placeholder={t("auth.password")}
        aria-label={t("auth.password")}
        value={password}
        minLength={8}
        onChange={(e) => {
          setPassword(e.target.value);
          clearFieldError("password");
        }}
        error={fieldErrors.password}
      />
      {error && <p className="text-sm font-bold text-destructive">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? t("auth.creatingAccount") : t("auth.register")}
      </Button>
    </form>
  );
}

/** One half of the card: the form for `mode`. On desktop the inactive half
 * fades out and slides away; on mobile it is hidden entirely. */
function FormSide({
  mode,
  active,
  children,
}: {
  mode: AuthMode;
  active: boolean;
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const isRegister = mode === "register";
  return (
    <motion.div
      className={cn(
        "relative w-full md:absolute md:top-0 md:h-full md:w-1/2",
        isRegister ? "md:left-0" : "md:right-0",
        !active && "max-md:hidden",
      )}
      initial={{ opacity: 0, x: isRegister ? -32 : 32 }}
      animate={{
        opacity: active ? 1 : 0,
        x: active ? 0 : isRegister ? -32 : 32,
      }}
      transition={{ duration: 0.5, delay: active ? 0.45 : 0, ease: EASE }}
      aria-hidden={!active}
      style={{ pointerEvents: active ? "auto" : "none" }}
    >
      <div className="flex h-full items-center justify-center px-6 py-10 md:px-10">
        <div className="w-full max-w-[360px]">
          <h1 className="mb-6 font-display text-4xl font-extrabold tracking-[-0.02em]">
            {isRegister ? t("auth.registerHeading") : t("auth.loginHeading")}
          </h1>
          {/* Disabled while inactive so hidden fields can't be tabbed to. */}
          <fieldset disabled={!active} className="contents">
            {children}
          </fieldset>
        </div>
      </div>
    </motion.div>
  );
}

export default function AuthCard({
  mode,
  next,
}: {
  mode: AuthMode;
  next?: string;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const other: AuthMode = mode === "login" ? "register" : "login";
  const panel = PANEL[mode];
  /** The panel sweeps in from the opposite side on mount (the toggle swaps
   * routes, so the card remounts and the sweep replays). */
  const shapeFrom = SHAPE_LEFT[other];
  const shapeTo = SHAPE_LEFT[mode];
  const textFrom = other === "register" ? "50%" : "0%";
  const textTo = mode === "register" ? "50%" : "0%";
  /** The return-to target survives the login/register toggle. */
  const nextQuery = next ? `?next=${encodeURIComponent(next)}` : "";

  function toggle() {
    router.replace(
      `${other === "login" ? "/login" : "/register"}${nextQuery}`,
    );
  }

  return (
    <div className="mx-auto w-full max-w-[850px]">
      {/* Brand above the card: the shop logo (same file as the Header;
          its cream background blends with the page) + the one-line
          intro + a way back to browsing without signing in. Compact on
          purpose — on a phone the card + form below must stay reachable
          without the brand block pushing them off-screen. */}
      <div className="mb-5 text-center">
        <Link href="/" aria-label={t("auth.browseAria")}>
          <Image
            src="/shoppie-logo.png"
            alt="shoppie"
            width={2736}
            height={912}
            priority
            className="mx-auto h-8 w-auto sm:h-10"
          />
        </Link>
        <Link
          href="/"
          className="mt-1 inline-block text-sm font-bold underline"
        >
          {t("auth.browseProducts")}
        </Link>
      </div>
      <div className="relative flex flex-col overflow-hidden rounded-[30px] bg-white shadow-[0_20px_60px_rgba(23,20,15,0.15)] md:block md:h-[550px]">
        {/* Mobile: compact ink banner on top with the toggle button. */}
        <div className="bg-ink px-6 py-7 text-center text-cream md:hidden">
          <h2 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
            {t(panel.heading)}
          </h2>
          <p className="mt-1 text-sm text-cream/80">{t(panel.text)}</p>
          <Button
            variant="secondary"
            onClick={toggle}
            className="mt-4 border-cream/70 bg-transparent text-cream hover:bg-cream/10 hover:text-cream"
          >
            {t(panel.button)}
          </Button>
        </div>

        <FormSide mode="register" active={mode === "register"}>
          <RegisterForm next={next} />
        </FormSide>
        <FormSide mode="login" active={mode === "login"}>
          <LoginForm next={next} />
        </FormSide>

        {/* Desktop: the ink panel sweeps across the card. The inline
         * `left` matches the animation's start so there is no flash of
         * the panel on the wrong side before JS runs. */}
        <motion.div
          aria-hidden
          className="absolute top-0 hidden h-full w-[300%] rounded-[150px] bg-ink md:block"
          style={{ left: shapeFrom }}
          initial={{ left: shapeFrom }}
          animate={{ left: shapeTo }}
          transition={{ duration: SWEEP_SECONDS, ease: EASE }}
        />
        {/* Desktop: panel text rides with the panel, fading in late.
         * (No aria-hidden here — the toggle button inside must stay in
         * the accessibility tree.) */}
        <motion.div
          className="absolute top-0 hidden h-full w-1/2 md:flex md:items-center md:justify-center"
          style={{ left: textFrom }}
          initial={{ left: textFrom }}
          animate={{ left: textTo }}
          transition={{ duration: SWEEP_SECONDS, ease: EASE }}
        >
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.55, ease: EASE }}
            className="px-8 text-center text-cream"
          >
            <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em]">
              {t(panel.heading)}
            </h2>
            <p className="mt-3 text-sm text-cream/80">{t(panel.text)}</p>
            <Button
              variant="secondary"
              onClick={toggle}
              className="mt-6 h-11 border-cream/70 bg-transparent px-8 text-cream hover:bg-cream/10 hover:text-cream"
            >
              {t(panel.button)}
            </Button>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
