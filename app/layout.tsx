import { AccountSync } from "@/components/AccountSync";
import type { Metadata, Viewport } from "next";
import { Nunito, Quicksand, Roboto } from "next/font/google";
import { ViewTransition } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider } from "@/lib/cart";
import "./globals.css";

/* Three families, one job each (all variable, so every weight is one file):
   Quicksand for headings and the logo, Nunito for body text and controls, Roboto for figures and machine data
   (prices, order numbers, IMEI, codes). globals.css points --font-display, --font-sans and --font-num at them. */
const quicksand = Quicksand({ variable: "--font-quicksand", subsets: ["latin", "latin-ext"] });
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin", "latin-ext"] });
const roboto = Roboto({ variable: "--font-roboto", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "volt. — Phones, laptops and repairs",
  description: "New, UK used and refurbished phones and laptops, checked in our own lab. Same-day repairs in Lagos.",
};

export const viewport: Viewport = {
  themeColor: "#F5F5F2",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${quicksand.variable} ${nunito.variable} ${roboto.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <CartProvider>
          <ViewTransition default="page">
            <div className="flex min-h-full flex-1 flex-col">{children}</div>
          </ViewTransition>
          <CartDrawer />
          <AccountSync />
        </CartProvider>
      </body>
    </html>
  );
}
