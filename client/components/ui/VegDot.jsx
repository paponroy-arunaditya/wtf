export default function VegDot({ isVeg }) {
  return (
    <span
      title={isVeg ? "Veg" : "Non-veg"}
      aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
      className={`inline-grid h-4 w-4 shrink-0 place-items-center rounded-[4px] border-2 ${
        isVeg ? "border-leaf" : "border-red-700"
      } bg-white`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isVeg ? "bg-leaf" : "bg-red-700"}`} />
    </span>
  );
}
