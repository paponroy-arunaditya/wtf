"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { formatINR } from "@/lib/format";
import CartItemRow from "./CartItemRow";
import CartSummary from "./CartSummary";
import Button from "@/components/ui/Button";

export default function CartDrawer() {
  const { items, total, totalItems, isCartOpen, closeCart } = useCart();
  const { customer } = useAuth();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e) => e.key === "Escape" && closeCart();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isCartOpen, closeCart]);

  if (!isCartOpen || customer?.isOwner) return null; // no cart in owner mode

  return (
    <div className="fixed inset-0 z-[70]">
      <button aria-label="Close cart" onClick={closeCart} className="absolute inset-0 bg-ink/60 backdrop-blur-sm" />
      <aside
        aria-label="Your cart"
        className="animate-slide-right absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-cream shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-4">
          <h2 className="font-display text-xl font-extrabold">
            Your cart {totalItems > 0 && <span className="text-flame">· {totalItems}</span>}
          </h2>
          <button onClick={closeCart} aria-label="Close cart" className="grid h-9 w-9 place-items-center rounded-full bg-ink/5 text-lg hover:bg-ink/10">
            ✕
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="text-6xl" aria-hidden>🛒</span>
            <p className="font-display text-xl font-bold">Your cart is hungry</p>
            <p className="text-ink/60">Add some momo, rolls or a cold coffee to get started.</p>
            <Link href="/menu" onClick={closeCart}>
              <Button className="mt-2">Explore the menu</Button>
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {items.map((item) => (
                <CartItemRow key={`${item.itemId}-${item.variantId}`} item={item} />
              ))}
              <CartSummary />
            </div>
            <div className="border-t border-ink/10 bg-paper px-5 py-4">
              <Link href="/checkout" onClick={closeCart}>
                <Button className="w-full py-3.5 text-base">
                  Proceed to checkout · {formatINR(total)}
                </Button>
              </Link>
              <Link href="/cart" onClick={closeCart} className="mt-2 block text-center text-sm font-semibold text-ink/60 hover:text-flame">
                View full cart
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
