"use client";

import { useCallback, useEffect, useState } from "react";
import { StarRating, StarInput } from "./StarRating";
import { Icon } from "./icons";

type Review = {
  id: string;
  slug: string;
  userName: string;
  rating: number;
  title: string;
  body: string;
  verified: boolean;
  helpful: number;
  createdAt: string;
};

type ReviewData = {
  reviews: Review[];
  total: number;
  average: number;
  distribution: [number, number, number, number, number];
};

export function ReviewSection({ slug }: { slug: string }) {
  const [data, setData] = useState<ReviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(() => {
    return fetch(`/api/reviews?slug=${encodeURIComponent(slug)}`)
      .then(async (r) => {
        if (r.ok) setData(await r.json());
      })
      .catch(() => { /* network error */ })
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <section className="flex flex-col gap-4 md:gap-5">
        <h2 className="font-display text-xl font-bold tracking-[-0.02em] md:text-[28px]">Reviews</h2>
        <div className="flex items-center gap-3 text-sm font-medium text-muted">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/20 border-t-ink" />
          Loading reviews...
        </div>
      </section>
    );
  }

  const total = data?.total ?? 0;
  const avg = data?.average ?? 0;
  const dist = data?.distribution ?? [0, 0, 0, 0, 0];

  return (
    <section className="flex flex-col gap-6 md:gap-8">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold tracking-[-0.02em] md:text-[28px]">
          Reviews {total > 0 && <span className="text-muted">({total})</span>}
        </h2>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="btn btn-outline px-4 py-2.5 text-sm"
        >
          {showForm ? "Cancel" : "Write a review"}
        </button>
      </div>

      {showForm && (
        <ReviewForm
          slug={slug}
          onDone={() => {
            setShowForm(false);
            load();
          }}
        />
      )}

      {total > 0 ? (
        <div className="flex flex-col gap-6 lg:flex-row lg:gap-10">
          <Aggregate average={avg} total={total} distribution={dist} />
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            {data!.reviews.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </div>
        </div>
      ) : (
        !showForm && (
          <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
            <p className="text-[15px] font-bold">No reviews yet</p>
            <p className="text-sm font-medium text-muted">Be the first to share your experience with this product.</p>
          </div>
        )
      )}
    </section>
  );
}

function Aggregate({
  average,
  total,
  distribution,
}: {
  average: number;
  total: number;
  distribution: [number, number, number, number, number];
}) {
  return (
    <div className="card flex w-full flex-col gap-4 px-5 py-6 md:px-7 md:py-7 lg:w-[320px] lg:shrink-0">
      <div className="flex flex-col items-center gap-1">
        <span className="num font-display text-[48px] font-bold leading-none">{average.toFixed(1)}</span>
        <StarRating value={average} size={20} className="text-amber-500" />
        <span className="text-sm font-medium text-muted">{total} review{total !== 1 ? "s" : ""}</span>
      </div>
      <div className="flex flex-col gap-2">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = distribution[star - 1];
          const pct = total > 0 ? (count / total) * 100 : 0;
          return (
            <div key={star} className="flex items-center gap-2.5 text-[13px]">
              <span className="num w-3 text-right font-semibold">{star}</span>
              <svg width={12} height={12} viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.5" className="shrink-0 text-amber-500">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/[0.06]">
                <div className="h-full rounded-full bg-amber-500 transition-all duration-300" style={{ width: `${pct}%` }} />
              </div>
              <span className="num w-7 text-right font-medium text-muted">{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const date = new Date(review.createdAt);
  const formatted = date.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="card flex flex-col gap-3 px-5 py-5 md:px-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-bold">{review.userName}</span>
            {review.verified && (
              <span className="flex items-center gap-1 text-xs font-semibold text-success">
                <Icon name="check" size={12} strokeWidth={2.6} />
                Verified purchase
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <StarRating value={review.rating} size={14} className="text-amber-500" />
            <span className="text-xs font-medium text-muted">{formatted}</span>
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <h3 className="text-[15px] font-bold">{review.title}</h3>
        <p className="text-sm font-medium leading-relaxed text-ink-2">{review.body}</p>
      </div>
    </div>
  );
}

function ReviewForm({ slug, onDone }: { slug: string; onDone: () => void }) {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) { setError("Please select a star rating."); return; }
    if (!title.trim()) { setError("Give your review a title."); return; }
    if (!body.trim()) { setError("Write a few words about your experience."); return; }

    setSubmitting(true);
    setError(null);
    try {
      const r = await fetch("/api/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, rating, title: title.trim(), body: body.trim() }),
      });
      if (!r.ok) {
        const data = await r.json().catch(() => null);
        setError(data?.message ?? "Something went wrong. Try again.");
        setSubmitting(false);
        return;
      }
      onDone();
    } catch {
      setError("Network error. Check your connection and try again.");
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="card flex flex-col gap-4 px-5 py-5 md:px-7 md:py-6">
      <h3 className="font-display text-lg font-semibold">Write a review</h3>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-bold">Your rating</span>
        <StarInput value={rating} onChange={setRating} />
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold">Title</span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          placeholder="Sum it up in a few words"
          className="input"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold">Your review</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={2000}
          rows={4}
          placeholder="What did you like or dislike? How's the battery, screen, speed?"
          className="input resize-none"
        />
      </label>

      {error && (
        <p className="text-[13px] font-medium text-danger">{error}</p>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={submitting} className="btn btn-primary px-6 py-3 text-sm disabled:opacity-70">
          {submitting ? "Submitting..." : "Submit review"}
        </button>
        <button type="button" onClick={onDone} className="text-sm font-bold text-muted hover:text-ink">
          Cancel
        </button>
      </div>
    </form>
  );
}
