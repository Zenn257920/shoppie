"use client";

import { useEffect } from "react";

// Registers public/sw.js (static-asset caching only — see that file for
// the rules). Production only, so dev never serves stale build assets.
// Renders nothing; a failed registration is ignored, the shop works
// exactly the same without the service worker.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {
          // Non-fatal: no offline/static caching, nothing else changes.
        });
    };

    if (document.readyState === "complete") {
      register();
      return;
    }
    window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}
