
import MenuItemCard from "./MenuItemCard";

export default function MenuCategory({ category }) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-bold">
        {category.name}
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {category.items.map((item) => (
          <MenuItemCard key={item._id} item={item} />
        ))}
      </div>
    </section>
  );
}
