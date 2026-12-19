import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito, Noto_Sans_Myanmar, Playfair_Display } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Providers } from "@/store/Providers";
import { AuthGate } from "@/components/shop/AuthGate";
import { LanguageProvider } from "@/lib/i18n";
import { ServiceWorkerRegister } from "@/components/shop/ServiceWorkerRegister";
import { ShopAgentLazy } from "@/components/shop/ShopAgentLazy";
import { SHOP_NAME, SHOP_URL } from "@/lib/constants";

const baloo = Baloo_2({
  variable: "--font-baloo",
  subsets: ["latin"],
  weight: ["700", "800"],
});
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});
const myanmar = Noto_Sans_Myanmar({
  variable: "--font-myanmar",
  subsets: ["myanmar"],
  weight: ["400", "700"],
});
// Editorial display headlines (Kestrel × Lunera, DESIGN.md §22).
// Baloo 2 stays for the logo, buttons, prices and stats.
const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});

const SITE_DESCRIPTION =
  "Online clothes shop in Myanmar — browse clothes, order online, pay by Cash on Delivery, KBZPay or WavePay. Flat 5,000 Ks delivery per order.";

export const metadata: Metadata = {
  metadataBase: new URL(SHOP_URL),
  title: {
    default: `${SHOP_NAME} — Online Shop`,
    template: `%s | ${SHOP_NAME}`,
  },
  description: SITE_DESCRIPTION,
  // Icons are generated at runtime (src/app/icons/[size]/route.tsx) —
  // no binary icon files in the repo. These explicit links override
  // the legacy src/app/favicon.ico in the document head.
  icons: {
    icon: [
      { url: "/icons/48", sizes: "48x48", type: "image/png" },
      { url: "/icons/192", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/180", sizes: "180x180", type: "image/png" }],
  },
  // Share previews (Facebook / Messenger are the main traffic route):
  // product pages override title/description/image via
  // generateMetadata in src/app/products/[id]/page.tsx.
  openGraph: {
    type: "website",
    siteName: SHOP_NAME,
    title: `${SHOP_NAME} — Online Shop`,
    description: SITE_DESCRIPTION,
    url: SHOP_URL,
    locale: "my_MM",
    images: [{ url: "/shoppie-logo.png", alt: SHOP_NAME }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SHOP_NAME} — Online Shop`,
    description: SITE_DESCRIPTION,
    images: ["/shoppie-logo.png"],
  },
};

// Browser chrome / installed-app colour = paper (DESIGN.md §22),
// matching the manifest theme_color.
export const viewport: Viewport = {
  themeColor: "#F4F3F0",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${baloo.variable} ${nunito.variable} ${myanmar.variable} ${playfair.variable} antialiased`}
      >
        <LanguageProvider>
          <Providers>
            <AuthGate>{children}</AuthGate>
            <ShopAgentLazy />
          </Providers>
        </LanguageProvider>
        <Analytics />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
