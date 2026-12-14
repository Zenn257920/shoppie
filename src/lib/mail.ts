import { appendFile, mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * Mail sending (Fix 3, 2026-12-05) — Gmail SMTP, the same pattern
 * as Smart Ride / the expense tracker.
 *
 * Configure with:
 *   GMAIL_USER          the Gmail address the mail is sent from
 *   GMAIL_APP_PASSWORD  a 16-character App Password (Google Account →
 *                       Security → 2-Step Verification → App
 *                       passwords). A normal Gmail password does not
 *                       work here.
 *
 * The transporter is created lazily so a missing configuration only
 * fails when an email is actually sent, not at server startup.
 *
 * Test inbox (dev/test only): when MAIL_MOCK=true, no SMTP is used —
 * each message is appended as JSON to a file under MAIL_MOCK_DIR
 * (default /tmp/shoppie-test-mail). The mock never runs in
 * production: it is only active when the env flag is set explicitly.
 *
 * Never log the message body, the reset URL, or any credential.
 * The reset URL contains a single-use token.
 */

let transporter: Transporter | null = null;

function isMock(): boolean {
  return process.env.MAIL_MOCK === "true";
}

function getTransporter(): Transporter {
  if (isMock()) {
    // jsonTransport builds the MIME message without sending it.
    return nodemailer.createTransport({ jsonTransport: true });
  }
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    throw new Error(
      "Email sending is not configured. Set GMAIL_USER and GMAIL_APP_PASSWORD.",
    );
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
    });
  }
  return transporter;
}

export async function sendMail(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const from = process.env.GMAIL_USER ?? "shoppie";
  const info = await getTransporter().sendMail({
    from: `"Shoppie" <${from}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  });
  if (isMock()) {
    // Keep the "inbox" as one JSON message per line so a test can
    // read the latest mail (and the reset link in it) back.
    const dir = process.env.MAIL_MOCK_DIR ?? "/tmp/shoppie-test-mail";
    await mkdir(resolve(dir), { recursive: true });
    await appendFile(
      join(resolve(dir), "mail.jsonl"),
      `${JSON.stringify({ to: options.to, subject: options.subject, text: options.text, html: options.html, messageId: info.messageId ?? null })}\n`,
      "utf8",
    );
  }
}

/**
 * Password-reset link email. Called by Better Auth's built-in reset
 * flow (see src/lib/auth.ts) with the reset URL it generated. The
 * link is valid for 1 hour and single-use (Better Auth deletes the
 * verification token after a successful reset).
 */
export async function sendResetPasswordEmail(
  email: string,
  url: string,
): Promise<void> {
  await sendMail({
    to: email,
    subject: "Reset your Shoppie password",
    text: `You asked to reset your Shoppie password. Open this link to choose a new one (it expires in 1 hour and can only be used once): ${url} If you did not ask for this, you can ignore this email.`,
    html: `<p>You asked to reset your Shoppie password. Open the link below to choose a new one (it expires in 1 hour and can only be used once):</p><p><a href="${url}">Reset my password</a></p><p>If you did not ask for this, you can ignore this email.</p>`,
  });
}
