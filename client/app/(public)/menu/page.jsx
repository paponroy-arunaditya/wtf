"use client";

import MenuSection from "@/components/menu/MenuSection";

export default function MenuPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="font-display text-4xl font-extrabold">Our menu 🍽️</h1>
      <p className="mb-7 mt-2 text-ink/60">
        19 items, everything ₹100 or less. Swipe a category, tap it, dig in.
      </p>
      <MenuSection />
    </div>
  );
}
