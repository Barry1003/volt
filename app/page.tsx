import { Suspense } from "react";
import { Explore } from "@/components/Explore";

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ground" />}>
      <Explore />
    </Suspense>
  );
}
