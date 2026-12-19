import type { Metadata } from "next";
import { WebsiteHeader } from "@/components/website/WebsiteHeader";
import { WebsiteFooter } from "@/components/website/WebsiteFooter";
import { ServicesClient } from "@/components/website/ServicesClient";

export const metadata: Metadata = {
  title: "Services — volt.",
  description: "Repairs, lab testing, warranty, and trade-in. Everything we do beyond selling gadgets.",
};

export default function ServicesPage() {
  return (
    <>
      <WebsiteHeader />
      <ServicesClient />
      <WebsiteFooter />
    </>
  );
}
