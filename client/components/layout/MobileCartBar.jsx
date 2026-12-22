"use client";

import { usePathname } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { formatINR } from "@/lib/format";
import { useMounted } from "@/lib/useMounted";

export default function MobileCartBar() {
  const pathname = usePathname();
  const { totalItems, total, openCart, isCartOpen } = useCart();
  const { customer } = useAuth();
  const mounted = useMounted();
  if (!mounted || customer?.isOwner || totalItems === 0 || isCartOpen || pathname === "/checkout" || pathname === "/cart") return null;
  return (
    <button
      type="button"
      onClick={openCart}
      className="animate-pop fixed bottom-4 left-4 right-4 z-40 flex items-center justify-between rounded-2xl bg-flame px-5 py-3.5 font-bold text-white shadow-[0_16px_32px_-12px_rgba(240,78,18,0.9)] sm:left-auto sm:right-6 sm:w-96"
    >
      <span>🛒 {totalItems} item{totalItems === 1 ? "" : "s"} · {formatINR(total)}</span>
      <span>View cart →</span>
    </button>
  );
}
