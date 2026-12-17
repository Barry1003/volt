import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <span className="num font-display text-[72px] font-bold leading-none tracking-[-0.04em] text-faint">
        404
      </span>
      <h1 className="font-display text-2xl font-bold tracking-[-0.02em]">
        Page not found
      </h1>
      <p className="max-w-sm text-[15px] font-medium text-muted">
        The page you’re looking for doesn’t exist or has been moved.
      </p>
      <div className="mt-2 flex gap-3">
        <Link href="/shop" className="btn btn-primary px-6 py-3.5 text-sm">
          Back to the shop
        </Link>
      </div>
    </main>
  );
}
