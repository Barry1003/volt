import { AccountSync } from "@/components/AccountSync";
import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import { ViewTransition } from "react";
import { CartDrawer } from "@/components/CartDrawer";
import { CartProvider } from "@/lib/cart";
import "./globals.css";

/* One family for display and text. To go back to the old pair, swap this for Sora + Manrope and point
   --font-sans / --font-display in globals.css at them. */
const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"], weight: ["400", "500", "600", "700", "800"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["500"] });

export const metadata: Metadata = {
  title: "volt. — Phones, laptops and repairs",
  description: "New, UK used and refurbished phones and laptops, checked in our own lab. Same-day repairs in Lagos.",
};

export const viewport: Viewport = {
  themeColor: "#F5F5F2",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${schibsted.variable} ${mono.variable} h-full`}>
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
