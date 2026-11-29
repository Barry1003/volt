import { Suspense } from "react";
import { Booked } from "./Booked";

export default function BookedPage() {
  return (
    <Suspense fallback={<main className="min-h-screen" />}>
      <Booked />
    </Suspense>
  );
}
