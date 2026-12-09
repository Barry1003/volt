"use client";

/**
 * Text whose digits roll to their new value (prices, totals, counts), so a change reads as a change.
 * Screen readers get the plain text. Non-digits (₦, commas) sit still.
 */
export function RollingNumber({ value, className = "" }: { value: string; className?: string }) {
  const chars = Array.from(value);
  return (
    <span className={`relative inline-flex overflow-hidden leading-[1.15] ${className}`}>
      <span className="sr-only">{value}</span>
      {chars.map((ch, i) =>
        /\d/.test(ch) ? (
          // keyed from the right, so ₦980,000 → ₦1,160,000 keeps the units column in place
          // the invisible current digit sets the column's width, so a "1" doesn't take the room of a "0"
          <span key={`d${chars.length - i}`} aria-hidden className="relative inline-block h-[1.15em] overflow-hidden">
            <span className="invisible">{ch}</span>
            <span
              className="absolute inset-x-0 top-0 flex flex-col items-center transition-transform duration-[420ms] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none"
              style={{ transform: `translateY(${-Number(ch) * 1.15}em)` }}
            >
              {DIGITS.map((d) => (
                <span key={d} className="block h-[1.15em]">
                  {d}
                </span>
              ))}
            </span>
          </span>
        ) : (
          <span key={`c${chars.length - i}`} aria-hidden className="inline-block">
            {ch}
          </span>
        ),
      )}
    </span>
  );
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
