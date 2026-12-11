import type { Metadata } from "next";
import { Baloo_2, Nunito, Noto_Sans_Myanmar, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Providers } from "@/store/Providers";
import { AuthGate } from "@/components/shop/AuthGate";
import { SHOP_NAME } from "@/lib/constants";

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

export const metadata: Metadata = {
  title: `${SHOP_NAME} — Online Shop`,
  description: "Clothes shop — browse, order, pay by COD, KBZPay or WavePay.",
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
        <Providers>
          <AuthGate>{children}</AuthGate>
        </Providers>
      </body>
    </html>
  );
}
