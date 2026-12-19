"use client";

import { ORDER_STEPS, statusLabel } from "@/lib/format";

/** Pending → Accepted → Preparing → Out for delivery → Delivered */
export default function StatusTimeline({ status }) {
  if (status === "cancelled" || status === "rejected") {
    return (
      <p className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 font-semibold text-red-700">
        {status === "cancelled" ? "✕ This order was cancelled." : "✕ This order was rejected by the restaurant."}
      </p>
    );
  }
  const current = ORDER_STEPS.findIndex((s) => s.key === status);

  return (
    <ol aria-label={`Order status: ${statusLabel(status)}`} className="flex items-start">
      {ORDER_STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={step.key} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && (
              <span className={`absolute right-1/2 top-3.5 h-1 w-full rounded ${i <= current ? "bg-flame" : "bg-ink/15"}`} aria-hidden />
            )}
            <span
              className={`relative z-10 grid h-7 w-7 place-items-center rounded-full border-2 text-xs font-bold ${
                done
                  ? "border-flame bg-flame text-white"
                  : active
                    ? "border-flame bg-paper text-flame ring-4 ring-orange-200"
                    : "border-ink/20 bg-paper text-ink/40"
              }`}
              aria-hidden
            >
              {done ? "✓" : i + 1}
            </span>
            <span className={`mt-1.5 px-0.5 text-[11px] font-semibold leading-tight sm:text-xs ${active ? "text-flame" : done ? "text-ink" : "text-ink/45"}`}>
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
