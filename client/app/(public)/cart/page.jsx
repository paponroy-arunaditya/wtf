
"use client";

import Link from "next/link";

import { useCart } from "@/context/CartContext";
import CartItemRow from "@/components/cart/CartItemRow";
import CartSummary from "@/components/cart/CartSummary";

export default function CartPage() {
  const { items } = useCart();

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-8">
        Your Cart
      </h1>

      {items.length === 0 ? (
        <div className="text-center py-16 space-y-4">
          <p className="text-gray-500">
            Your cart is empty.
          </p>

          <Link
            href="/menu"
            className="inline-block bg-orange-600 text-white px-5 py-2 rounded-lg"
          >
            Explore Menu
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2">
            {items.map((item) => (
              <CartItemRow
                key={`${item.itemId}-${item.variantId}`}
                item={item}
              />
            ))}
          </div>

          <div>
            <CartSummary />
          </div>
        </div>
      )}
    </div>
  );
}
