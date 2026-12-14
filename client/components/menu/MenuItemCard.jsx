
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

export default function MenuItemCard({ item }) {
  const router = useRouter();

  const { customer, loading } = useAuth();
  const { addToCart } = useCart();

  const [selectedVariant, setSelectedVariant] = useState(
    item.variants?.[0]
  );

  const [added, setAdded] = useState(false);

  if (!selectedVariant) return null;

  const handleAdd = () => {
    // Wait until authentication status is known
    if (loading) return;

    // Redirect guests to login
    if (!customer) {
      router.push("/auth");
      return;
    }

    // Add only authenticated customers
    addToCart(item, selectedVariant);

    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <div className="border rounded-xl overflow-hidden bg-white">

      {item.image && (
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-44 object-cover"
        />
      )}

      <div className="p-4 space-y-3">

        <div>
          <h3 className="font-semibold text-lg">
            {item.name}
          </h3>

          <p className="text-sm text-gray-500">
            {item.description}
          </p>
        </div>

        {item.variants.length > 1 && (
          <div className="flex gap-2 flex-wrap">
            {item.variants.map((variant) => (
              <button
                key={variant._id}
                onClick={() => setSelectedVariant(variant)}
                className={`px-3 py-1 rounded-lg border text-sm ${
                  selectedVariant._id === variant._id
                    ? "bg-orange-600 text-white"
                    : "border-gray-300"
                }`}
              >
                {variant.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex justify-between items-center">

          <span className="font-bold text-lg">
            ₹{selectedVariant.price}
          </span>

          <button
            onClick={handleAdd}
            disabled={
              loading ||
              !item.isAvailable
            }
            className="bg-orange-600 text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            {loading
              ? "Loading..."
              : !item.isAvailable
                ? "Unavailable"
                : added
                  ? "Added"
                  : customer
                    ? "Add"
                    : "Login to Add"}
          </button>

        </div>
      </div>
    </div>
  );
}
