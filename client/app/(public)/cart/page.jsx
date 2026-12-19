"use client";

import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { formatINR } from "@/lib/format";
import CartItemRow from "@/components/cart/CartItemRow";
import CartSummary from "@/components/cart/CartSummary";
import Button from "@/components/ui/Button";

export default function CartPage() {
  const { items, total, clearCart } = useCart();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-end justify-between gap-4">
        <h1 className="font-display text-4xl font-extrabold">Your cart 🛒</h1>
        {items.length > 0 && (
          <button type="button" onClick={clearCart} className="font-semibold text-red-600 hover:underline">
            Clear cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-8 rounded-3xl border-2 border-dashed border-ink/20 bg-paper px-6 py-16 text-center">
          <p className="text-6xl" aria-hidden>🛒</p>
          <p className="mt-4 font-display text-2xl font-bold">Your cart is hungry</p>
          <p className="mt-1 text-ink/60">Momo, rolls, noodles — all ₹100 or less.</p>
          <Link href="/menu">
            <Button className="mt-6">Explore the menu</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-[1.5fr_1fr]">
          <div className="space-y-3">
            {items.map((item) => (
              <CartItemRow key={`${item.itemId}-${item.variantId}`} item={item} />
            ))}
            <Link href="/menu" className="inline-block pt-1 font-semibold text-flame hover:underline">
              + Add more items
            </Link>
          </div>
          <div>
            <CartSummary />
            <Link href="/checkout">
              <Button className="mt-4 w-full py-3.5 text-base">
                Proceed to checkout · {formatINR(total)}
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
