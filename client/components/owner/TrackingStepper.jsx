"use client";

/**
 * Owner tracking stepper (Amit's screenshot): numbered circles joined
 * by a line — completed steps filled with a check, current step ringed
 * in orange, upcoming steps grey. The NEXT step's circle is the button:
 * tap it to advance one step. No repetitive action-button rows.
 *
 * steps: [{ key, label }] · currentIndex: index of current step
 * onAdvance: called when the next step is tapped (omit = read-only)
 */
export default function TrackingStepper({ steps, currentIndex, onAdvance, disabled, orderNumber }) {
  const nextIndex = currentIndex + 1;
  const hasNext = nextIndex < steps.length;

  return (
    <div
      className="flex w-full items-start"
      role="list"
      aria-label={`Tracking: currently ${steps[currentIndex]?.label || ""}${
        hasNext ? `, tap ${steps[nextIndex].label} to advance` : ""
      }`}
    >
      {steps.map((step, i) => {
        const done = i < currentIndex;
        const current = i === currentIndex;
        const isNext = i === nextIndex && !!onAdvance;
        const circle = (
          <span
            className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-sm font-extrabold transition sm:h-9 sm:w-9 ${
              done
                ? "border-flame bg-flame text-white"
                : current
                  ? "border-flame bg-paper text-flame ring-4 ring-flame/20"
                  : isNext
                    ? "border-ink/30 bg-paper text-ink/50 group-hover:border-flame group-hover:text-flame"
                    : "border-ink/20 bg-paper text-ink/40"
            }`}
          >
            {done ? "✓" : i + 1}
          </span>
        );
        const label = (
          <span
            className={`mt-1.5 block text-center text-[10px] leading-tight font-bold break-words sm:text-xs ${
              current ? "text-flame" : done ? "text-ink" : isNext ? "text-ink/60 group-hover:text-flame" : "text-ink/40"
            }`}
          >
            {step.label}
          </span>
        );

        return (
          <div key={step.key} role="listitem" aria-current={current ? "step" : undefined} className="relative flex-1">
            {/* connecting line */}
            {i > 0 && (
              <span
                aria-hidden
                className={`absolute top-4 right-1/2 left-[-50%] h-0.5 sm:top-[18px] ${
                  i <= currentIndex ? "bg-flame" : "bg-ink/15"
                }`}
              />
            )}
            {isNext ? (
              <button
                type="button"
                disabled={disabled}
                onClick={onAdvance}
                aria-label={`${orderNumber ? `${orderNumber}: ` : ""}mark ${step.label}`}
                title={`Tap to mark ${step.label}`}
                className="group relative flex w-full flex-col items-center disabled:opacity-50"
              >
                {circle}
                {label}
              </button>
            ) : (
              <div className="relative flex w-full flex-col items-center">
                {circle}
                {label}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
