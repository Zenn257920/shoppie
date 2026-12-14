import type { MetadataRoute } from "next";

// PWA manifest (served at /manifest.webmanifest, linked automatically).
// Colours are DESIGN.md §22 tokens: paper #F4F3F0 for both the splash
// background and the browser chrome, so the installed app opens on the
// same paper colour as the shop pages. Icons are generated at runtime
// by src/app/icons/[size]/route.tsx (no binary files in the repo).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Shoppie",
    short_name: "Shoppie",
    description:
      "Online clothes shop in Myanmar — browse clothes, order online, pay by Cash on Delivery, KBZPay or WavePay. Flat 5,000 Ks delivery per order.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F4F3F0",
    theme_color: "#F4F3F0",
    lang: "en",
    categories: ["shopping"],
    icons: [
      {
        src: "/icons/192",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/512",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-512",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
