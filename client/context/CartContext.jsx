
"use client";

import {
  createContext,
  useContext,
  useState,
} from "react";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);

  const addToCart = (item, variant, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find(
        (cartItem) =>
          cartItem.itemId === item._id &&
          cartItem.variantId === variant._id
      );

      if (existing) {
        return prev.map((cartItem) =>
          cartItem.itemId === item._id &&
          cartItem.variantId === variant._id
            ? { ...cartItem, qty: cartItem.qty + qty }
            : cartItem
        );
      }

      return [
        ...prev,
        {
          itemId: item._id,
          variantId: variant._id,
          name: item.name,
          slug: item.slug,
          image: item.image,
          variantLabel: variant.label,
          price: variant.price,
          qty,
        },
      ];
    });
  };

  const updateQuantity = (itemId, variantId, qty) => {
    if (qty <= 0) {
      removeFromCart(itemId, variantId);
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.itemId === itemId &&
        item.variantId === variantId
          ? { ...item, qty }
          : item
      )
    );
  };

  const removeFromCart = (itemId, variantId) => {
    setItems((prev) =>
      prev.filter(
        (item) =>
          !(
            item.itemId === itemId &&
            item.variantId === variantId
          )
      )
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce(
    (sum, item) => sum + item.qty,
    0
  );

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        subtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
