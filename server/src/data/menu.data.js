const single = (category, name, price) => ({
  category, name, variants: [{ label: "Regular", price }],
});
const dual = (category, name, full, half) => ({
  category, name, variants: [{ label: "Full", price: full }, { label: "Half", price: half }],
});

export const menuData = [
  single("Coffee", "Coffee", 20),
  single("Coffee", "Choco Coffee", 30),
  single("Coffee", "Black Coffee", 15),
  single("Coffee", "Cold Coffee", 50),

  dual("Noodles", "Veg Noodles", 60, 30),
  dual("Noodles", "Egg Noodles", 70, 40),
  dual("Noodles", "Chicken Noodles", 90, 60),
  dual("Noodles", "Egg Chicken Noodles", 100, 70),

  single("Rolls", "Egg Roll", 40),
  single("Rolls", "Chicken Roll", 60),
  single("Rolls", "Egg Chicken Roll", 70),

  single("Fried Items", "Fried Chicken (5 pcs)", 100),
  single("Fried Items", "Fried Leg Pieces", 60),
  single("Fried Items", "Fried Wings", 50),

  single("Drinks", "Blue Lagoon", 40),
  single("Drinks", "Virgin Mojito", 40),

  single("Momo", "Steam Momo", 50),
  single("Momo", "Fry Momo", 60),
  single("Momo", "Pan Fry Momo", 90),
];
