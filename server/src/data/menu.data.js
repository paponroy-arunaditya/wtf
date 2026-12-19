// Real WTF menu — 19 items, everything ₹100 or less.
// isVeg: egg/chicken/momo items are marked non-veg (Indian convention).
// isBestseller: one hero item per category.
const single = (category, name, price, opts = {}) => ({
  category,
  name,
  description: opts.description || "",
  isVeg: opts.isVeg ?? true,
  isBestseller: opts.isBestseller ?? false,
  variants: [{ label: "Regular", price }],
});
const dual = (category, name, full, half, opts = {}) => ({
  category,
  name,
  description: opts.description || "",
  isVeg: opts.isVeg ?? true,
  isBestseller: opts.isBestseller ?? false,
  variants: [
    { label: "Full", price: full },
    { label: "Half", price: half },
  ],
});

export const menuData = [
  single("Coffee", "Coffee", 20, { description: "Hot, strong and straight to the point." }),
  single("Coffee", "Choco Coffee", 30, { description: "Coffee with a chocolate hug." }),
  single("Coffee", "Black Coffee", 15, { description: "No milk, no nonsense, full kick." }),
  single("Coffee", "Cold Coffee", 50, {
    description: "Chilled, frothy and dangerously easy to finish.",
    isBestseller: true,
  }),

  dual("Noodles", "Veg Noodles", 60, 30, { description: "Wok-tossed with crunchy veggies." }),
  dual("Noodles", "Egg Noodles", 70, 40, {
    description: "Street-style hakka with scrambled egg.",
    isVeg: false,
  }),
  dual("Noodles", "Chicken Noodles", 90, 60, {
    description: "Smoky chicken strips in every bite.",
    isVeg: false,
  }),
  dual("Noodles", "Egg Chicken Noodles", 100, 70, {
    description: "The full works — egg, chicken, wok fire.",
    isVeg: false,
    isBestseller: true,
  }),

  single("Rolls", "Egg Roll", 40, {
    description: "Kolkata classic, flaky paratha and egg.",
    isVeg: false,
  }),
  single("Rolls", "Chicken Roll", 60, {
    description: "Juicy chicken, onions and tangy sauce.",
    isVeg: false,
    isBestseller: true,
  }),
  single("Rolls", "Egg Chicken Roll", 70, {
    description: "Double protein, double happiness.",
    isVeg: false,
  }),

  single("Fried Items", "Fried Chicken (5 pcs)", 100, {
    description: "Crispy, golden, five pieces of joy.",
    isVeg: false,
    isBestseller: true,
  }),
  single("Fried Items", "Fried Leg Pieces", 60, {
    description: "Crunch outside, juicy inside.",
    isVeg: false,
  }),
  single("Fried Items", "Fried Wings", 50, {
    description: "Small wings, big flavour.",
    isVeg: false,
  }),

  single("Drinks", "Blue Lagoon", 40, { description: "Electric blue, citrusy and cool." }),
  single("Drinks", "Virgin Mojito", 40, {
    description: "Mint, lime and soda — instant refresh.",
    isBestseller: true,
  }),

  single("Momo", "Steam Momo", 50, {
    description: "Soft, juicy and served with fiery chutney.",
    isVeg: false,
    isBestseller: true,
  }),
  single("Momo", "Fry Momo", 60, {
    description: "Crisp-fried momos with spicy dip.",
    isVeg: false,
  }),
  single("Momo", "Pan Fry Momo", 90, {
    description: "Seared, saucy and a little bit fancy.",
    isVeg: false,
  }),
];
