"use client";

import MenuItemCard from "./MenuItemCard";

/** One category block: heading + grid of items. */
export default function MenuCategory({ category, orderingOpen = true }) {
  if (!category.items?.length) return null;
  return (
    <section aria-label={category.name} className="scroll-mt-40">
      <div className="mb-4 flex items-baseline gap-3">
        <h3 className="font-display text-2xl font-extrabold">{category.name}</h3>
        <span className="text-sm font-medium text-ink/50">
          {category.items.length} item{category.items.length > 1 ? "s" : ""}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {category.items.map((item) => (
          <MenuItemCard key={item._id} item={item} orderingOpen={orderingOpen} />
        ))}
      </div>
    </section>
  );
}
