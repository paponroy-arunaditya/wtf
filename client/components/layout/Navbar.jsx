
"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

export default function Navbar() {
  const { customer, loading, logout } = useAuth();
  const { totalItems } = useCart();

  return (
    <nav className="border-b bg-white sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">

        <Link href="/" className="text-xl font-bold text-orange-600">
          WTF
        </Link>

        <div className="flex items-center gap-5 text-sm font-medium">
          <Link href="/menu">Menu</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>

          <Link href="/cart">
            Cart ({totalItems})
          </Link>

          {!loading && (
            customer ? (
              <>
                <Link href="/profile">
                  {customer.firstName}
                </Link>

                <button
                  onClick={logout}
                  className="text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <Link
                href="/auth"
                className="bg-orange-600 text-white px-4 py-2 rounded-lg"
              >
                Login
              </Link>
            )
          )}
        </div>

      </div>
    </nav>
  );
}
