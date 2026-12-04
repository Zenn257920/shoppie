import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/store/Providers";
import { Header } from "@/components/shop/Header";
import { Toast } from "@/components/shop/Toast";
import { SHOP_NAME } from "@/lib/constants";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>
          <Header />
          <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
          <footer className="border-t py-6 text-center text-sm text-gray-500">
            {SHOP_NAME} — Cash on Delivery, KBZPay, WavePay
          </footer>
          <Toast />
        </Providers>
      </body>
    </html>
  );
}
