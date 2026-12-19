import { headers } from "next/headers";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import { sendResetPasswordEmail } from "@/lib/mail";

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
    // Reset links live 1 hour (Better Auth's default, stated
    // explicitly) and are single-use — the verification token is
    // deleted after a successful reset. The link is emailed via
    // Gmail SMTP (src/lib/mail.ts, same pattern as Smart Ride /
    // the expense tracker). Requests are covered by the rateLimit
    // below; the forgot-password page always shows the same
    // confirmation message whether or not the email exists, so an
    // address can never be probed for an account.
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      await sendResetPasswordEmail(user.email, url);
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
      // Staff (2026-12-19): same rule — never client-settable, granted
      // only by an admin in Admin → Staff (or a direct DB change).
      is_staff: { type: "boolean", required: false, input: false },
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
