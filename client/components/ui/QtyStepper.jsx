"use client";

export default function QtyStepper({ qty, onChange, small = false }) {
  const btn = small ? "h-7 w-7 text-base" : "h-9 w-9 text-lg";
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-ink text-cream shadow">
      <button
        type="button"
        aria-label="Decrease quantity"
        onClick={() => onChange(qty - 1)}
        className={`${btn} grid place-items-center rounded-full hover:text-amber-glow font-bold`}
      >
        −
      </button>
      <span className="min-w-6 text-center font-bold tabular-nums">{qty}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={() => onChange(qty + 1)}
        className={`${btn} grid place-items-center rounded-full hover:text-amber-glow font-bold`}
      >
        +
      </button>
    </div>
  );
}
