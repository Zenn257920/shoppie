import { headers } from "next/headers";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg" }),
  // Register every origin the shop will live at BEFORE testing auth:
  // Better Auth rejects a reset link's redirectTo from an untrusted
  // origin with "Invalid redirectURL" (expense-tracker lesson 2026-12-01).
  // Live domain is shoppie.kaunghtetzanthar.com (chosen 2026-12-04 —
  // "shoppie", NOT "shop").
  trustedOrigins: [
    "http://localhost:3000",
    "https://shoppie.kaunghtetzanthar.com",
    "https://shoppie-rho-ten.vercel.app",
  ],
  emailAndPassword: {
    enabled: true,
    // Matches the register form's Zod rule (auth-schema.ts) — 8+ chars.
    minPasswordLength: 8,
    // TODO(password-reset): no mail sender is configured yet, so the
    // reset flow cannot send mail. When Gmail SMTP is added (same
    // pattern as Smart Ride's src/lib/mail.ts), wire sendResetPassword
    // here to send the link.
    sendResetPassword: async () => {
      throw new Error(
        "Password reset mail is not configured yet — ask the shop admin to reset it.",
      );
    },
  },
  user: {
    additionalFields: {
      phone: { type: "string", required: false },
      // NOTE: the key MUST stay `is_admin` (snake_case) — the drizzle
      // schema property is `is_admin` too, and the adapter looks the
      // field up by this name (see src/db/schema.ts).
      // SECURITY (Phase 1, 2026-12-05): `input: false` — clients must
      // NEVER be able to set this. Without it, anyone could sign up
      // (or update their profile) with `is_admin: true` in the payload
      // and become an admin. Admin is granted only by a direct DB
      // change by the owner. The flag is still returned in the
      // session/user object (output), so Header's admin link keeps
      // working; it just can't be sent in.
      is_admin: { type: "boolean", required: false, input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    storage: "memory",
  },
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
});

/** The signed-in user from the request, or null when logged out. */
export async function getCurrentUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}
