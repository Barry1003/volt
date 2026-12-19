import type { Metadata } from "next";
import { WebsiteHeader } from "@/components/website/WebsiteHeader";
import { WebsiteFooter } from "@/components/website/WebsiteFooter";
import { ContactClient } from "@/components/website/ContactClient";

export const metadata: Metadata = {
  title: "Contact — volt.",
  description: "Find us on Ikorodu Road, Lagos. Walk in for repairs, pickups, or just to say hi.",
};

export default function ContactPage() {
  return (
    <>
      <WebsiteHeader />
      <ContactClient />
      <WebsiteFooter />
    </>
  );
}
