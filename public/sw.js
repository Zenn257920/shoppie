// Shoppie service worker — static assets ONLY.
//
// Cached (cache-first): Next.js build assets (/_next/static/*, content-
// hashed so they never go stale), the generated app icons, the web app
// manifest, and the logo. Everything else — HTML pages, /api/*, auth,
// cart, checkout, orders, admin — is NEVER intercepted, so it always
// goes to the network and no personal data is ever stored in a cache.
// Cache name is versioned: bump it whenever this file changes so the
// activate handler purges chunks cached by the previous worker. A
// long-lived tab (admin left open across several deploys) otherwise
// keeps running the old JS bundle from memory/cache and behaves like
// an old version of the shop — e.g. the 2026-12-14 admin photo bug,
// where the edit form still showed the pre-fix "Photo uploaded"
// badge and uploads appeared to do nothing.
const CACHE_NAME = "shoppie-static-v2";
const CACHE_PREFIX = "shoppie-static-";

const PRECACHE_URLS = [
  "/manifest.webmanifest",
  "/icons/192",
  "/icons/512",
  "/icons/maskable-512",
];

function isCacheableStatic(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/shoppie-logo.png"
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        // Add one by one so a single failure can't block installation.
        Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url))),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Same-origin static assets only. Cross-origin (e.g. Vercel Blob
  // product photos) and everything else pass straight to the network.
  if (url.origin !== self.location.origin) return;
  if (!isCacheableStatic(url)) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
