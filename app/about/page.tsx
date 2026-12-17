import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { WebsiteHeader } from "@/components/website/WebsiteHeader";
import { WebsiteFooter } from "@/components/website/WebsiteFooter";
import { AboutClient } from "@/components/website/AboutClient";

export const metadata: Metadata = {
  title: "About — volt.",
  description: "We're a Lagos-based tech lab and store. Every device we sell is tested, graded, and backed by warranty.",
};

export default function AboutPage() {
  return (
    <>
      <WebsiteHeader />
      <AboutClient />
      <WebsiteFooter />
    </>
  );
}
