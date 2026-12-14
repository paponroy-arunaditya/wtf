
"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";

export default function CartSummary() {
  const { subtotal, totalItems } = useCart();

  return (
    <div className="border rounded-xl p-5 space-y-4">
      <h2 className="text-xl font-bold">Order Summary</h2>

      <div className="flex justify-between">
        <span>Items</span>
        <span>{totalItems}</span>
      </div>

      <div className="flex justify-between font-bold text-lg">
        <span>Subtotal</span>
        <span>₹{subtotal}</span>
      </div>

      <p className="text-xs text-gray-500">
        Final order total is calculated by the server.
      </p>

      <Link
        href="/checkout"
        className="block text-center bg-orange-600 text-white py-3 rounded-lg"
      >
        Proceed to Checkout
      </Link>
    </div>
  );
}
