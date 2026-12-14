"use client";

import { useEffect } from "react";

// Registers public/sw.js (static-asset caching only — see that file for
// the rules). Production only, so dev never serves stale build assets.
// Renders nothing; a failed registration is ignored, the shop works
// exactly the same without the service worker.
//
// Update handling (2026-12-14 admin photo bug): a tab left open across
// deploys keeps running the old JS bundle — client-side navigation
// never reloads it, and the old worker happily serves its cached
// chunks. So: check for a new worker on load and whenever the tab
// becomes visible again, and when a NEW worker takes control of a
// page that was already controlled (i.e. an update, not the first
// install), reload once so the page runs the fresh bundle. The
// reload is guarded so it can only happen once per page load, and
// first installs never trigger it.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;
    const onControllerChange = () => {
      if (!hadController || reloading) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      onControllerChange,
    );

    let registration: ServiceWorkerRegistration | null = null;
    const checkForUpdate = () => {
      registration?.update().catch(() => {
        // Offline or transient — the next visibility change retries.
      });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") checkForUpdate();
    };

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          registration = reg;
          checkForUpdate();
        })
        .catch(() => {
          // Non-fatal: no offline/static caching, nothing else changes.
        });
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register);
    }
    return () => {
      navigator.serviceWorker.removeEventListener(
        "controllerchange",
        onControllerChange,
      );
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("load", register);
    };
  }, []);

  return null;
}
