"use client";

import { addressLine } from "@/lib/format";

const ICONS = { Home: "🏠", Hostel: "🎓", Office: "💼", Other: "📍" };

export default function AddressCard({ address, selected, onSelect, onEdit, onDelete, dark = false }) {
  return (
    <div
      className={`rounded-2xl border-2 p-3.5 transition ${
        selected
          ? "border-flame bg-orange-50"
          : dark
            ? "border-white/15 bg-white/5 hover:border-white/40"
            : "border-ink/10 bg-paper hover:border-flame/60"
      }`}
    >
      <button type="button" onClick={() => onSelect?.(address)} className="w-full text-left">
        <span className="flex items-center gap-2 font-bold">
          <span aria-hidden>{ICONS[address.label] || "📍"}</span> {address.label}
          {address.isDefault && (
            <span className="rounded-full bg-leaf px-2 py-0.5 text-[11px] font-bold text-white">Default</span>
          )}
          {selected && <span className="ml-auto text-flame" aria-label="Selected">✓</span>}
        </span>
        <span className={`mt-1 block text-sm leading-snug ${dark && !selected ? "text-cream/70" : "text-ink/65"}`}>
          {addressLine(address)}
          {address.landmark && <> · Near {address.landmark}</>}
        </span>
      </button>
      {(onEdit || onDelete) && (
        <span className="mt-2 flex gap-3 text-sm font-semibold">
          {onEdit && (
            <button type="button" onClick={() => onEdit(address)} className="text-flame hover:underline">
              Edit on map
            </button>
          )}
          {onDelete && (
            <button type="button" onClick={() => onDelete(address)} className="text-red-500 hover:underline">
              Delete
            </button>
          )}
        </span>
      )}
    </div>
  );
}
