import { AccountSync } from "@/components/AccountSync";
import { CartSync } from "@/components/CartSync";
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
  openGraph: {
    title: "volt. — Phones, laptops and repairs",
    description: "New, UK used and refurbished phones and laptops, checked in our own lab. Same-day repairs in Lagos.",
    siteName: "volt.",
    type: "website",
    images: [{ url: "/og-default.png", width: 1200, height: 630, alt: "volt. — Phones, laptops and repairs" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#F5F5F2",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${quicksand.variable} ${nunito.variable} ${roboto.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "volt.",
              url: "https://voltt.store",
              description: "New, UK used and refurbished phones and laptops, checked in our own lab. Same-day repairs in Lagos.",
              logo: "https://voltt.store/og-default.png",
            }),
          }}
        />
        <CartProvider>
          <ViewTransition default="page">
            <div className="flex min-h-full flex-1 flex-col">{children}</div>
          </ViewTransition>
          <CartDrawer />
          <AccountSync />
          <CartSync />
        </CartProvider>
      </body>
    </html>
  );
}
