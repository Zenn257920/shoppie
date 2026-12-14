import type { NextConfig } from "next";

// Phase 3 — security headers (prepared 2026-12-07, finalized with
// Batch 1: Vercel Analytics hosts + blob: image previews + worker-src).
// CSP stays in Report-Only mode: violations are reported, nothing is
// blocked, until preview testing passes (images, login, checkout, admin
// proof view) — then the same policy moves to enforced CSP.
// HSTS is already set by Vercel, so it is not duplicated here.
const csp = [
  "default-src 'self'",
  // Next.js needs 'unsafe-inline' for its own inline scripts/styles.
  // va.vercel-scripts.com serves the Vercel Analytics script when it is
  // not proxied same-origin via /_vercel/insights/.
  "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com",
  "style-src 'self' 'unsafe-inline'",
  // Product photos come from the public Vercel Blob store; proofs are
  // served same-origin via /api/proofs/[id]; blob: is for local image
  // previews before upload (URL.createObjectURL). Fonts are self-hosted
  // by next/font (no Google Fonts fetch at runtime).
  "img-src 'self' blob: https://*.public.blob.vercel-storage.com",
  "font-src 'self'",
  // vitals.vercel-insights.com receives Vercel Analytics beacons.
  "connect-src 'self' https://vitals.vercel-insights.com",
  // Service worker (public/sw.js) and PWA manifest are same-origin.
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  { key: "Content-Security-Policy-Report-Only", value: csp },
];

const nextConfig: NextConfig = {
  // Removes the X-Powered-By: Next.js header (live audit 2026-12-06
  // showed it exposed).
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
