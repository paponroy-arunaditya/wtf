
"use client";

import { useCart } from "@/context/CartContext";

export default function CartItemRow({ item }) {
  const {
    updateQuantity,
    removeFromCart,
  } = useCart();

  return (
    <div className="flex items-center justify-between gap-4 border-b py-4">
      <div className="flex-1">
        <h3 className="font-semibold">{item.name}</h3>

        <p className="text-sm text-gray-500">
          {item.variantLabel} · ₹{item.price}
        </p>

        <button
          onClick={() =>
            removeFromCart(item.itemId, item.variantId)
          }
          className="text-red-500 text-sm mt-2"
        >
          Remove
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() =>
            updateQuantity(
              item.itemId,
              item.variantId,
              item.qty - 1
            )
          }
          className="border rounded px-3 py-1"
        >
          -
        </button>

        <span>{item.qty}</span>

        <button
          onClick={() =>
            updateQuantity(
              item.itemId,
              item.variantId,
              item.qty + 1
            )
          }
          className="border rounded px-3 py-1"
        >
          +
        </button>
      </div>

      <p className="font-semibold">
        ₹{item.price * item.qty}
      </p>
    </div>
  );
}
