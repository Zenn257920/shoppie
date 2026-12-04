import type { Metadata } from "next";
import { Baloo_2, Nunito, Noto_Sans_Myanmar } from "next/font/google";
import "./globals.css";
import { Providers } from "@/store/Providers";
import { Header } from "@/components/shop/Header";
import { Toast } from "@/components/shop/Toast";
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
        className={`${baloo.variable} ${nunito.variable} ${myanmar.variable} antialiased`}
      >
        <Providers>
          <Header />
          <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
          <footer className="border-t border-ink/10 py-6 text-center text-sm text-muted-foreground">
            {SHOP_NAME} — Cash on Delivery, KBZPay, WavePay
          </footer>
          <Toast />
        </Providers>
      </body>
    </html>
  );
}
