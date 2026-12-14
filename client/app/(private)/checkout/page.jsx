
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";

import { profileAPI, orderAPI } from "@/lib/axios";

import Spinner from "@/components/ui/Spinner";
import ErrorText from "@/components/ui/ErrorText";

export default function CheckoutPage() {
  const router = useRouter();

  const { customer, loading: authLoading } = useAuth();

  const {
    items,
    subtotal,
    clearCart,
  } = useCart();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState("");

  const [note, setNote] = useState("");

  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");

  // Fetch saved addresses
  useEffect(() => {
    if (authLoading) return;

    if (!customer) {
      router.replace("/auth");
      return;
    }

    const fetchAddresses = async () => {
      try {
        const { data } = await profileAPI.getAddresses();

        const customerAddresses = data.addresses || [];

        setAddresses(customerAddresses);

        const defaultAddress = customerAddresses.find(
          (address) => address.isDefault
        );

        setSelectedAddress(
          defaultAddress?._id || customerAddresses[0]?._id || ""
        );
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAddresses();
  }, [customer, authLoading, router]);

  // Place order
  const handlePlaceOrder = async () => {
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    if (addresses.length === 0) {
      setError("Please add a delivery address first.");
      return;
    }

    setPlacingOrder(true);
    setError("");

    try {
      const orderData = {
        items: items.map((item) => ({
          itemId: item.itemId,
          variantId: item.variantId,
          qty: item.qty,
        })),
        note,
        ...(selectedAddress
          ? { addressId: selectedAddress }
          : {}),
      };

      const { data } = await orderAPI.createOrder(orderData);

      clearCart();

      router.push(`/orders/${data.order._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setPlacingOrder(false);
    }
  };

  if (authLoading || loading) {
    return <Spinner />;
  }

  if (!customer) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">

      <h1 className="text-3xl font-bold mb-8">
        Checkout
      </h1>

      {error && <ErrorText>{error}</ErrorText>}

      {/* Cart Items */}
      <section className="mb-8 space-y-4">
        <h2 className="text-xl font-semibold">
          Your Order
        </h2>

        {items.map((item) => (
          <div
            key={`${item.itemId}-${item.variantId}`}
            className="flex justify-between border-b py-3"
          >
            <div>
              <p className="font-medium">{item.name}</p>

              <p className="text-sm text-gray-500">
                {item.variantLabel} × {item.qty}
              </p>
            </div>

            <p className="font-semibold">
              ₹{item.price * item.qty}
            </p>
          </div>
        ))}
      </section>

      {/* Delivery Address */}
      <section className="mb-8 space-y-4">
        <h2 className="text-xl font-semibold">
          Delivery Address
        </h2>

        {addresses.length === 0 ? (
          <div className="border rounded-xl p-4">
            <p className="text-gray-500 mb-3">
              You haven't saved any delivery addresses.
            </p>

            <button
              onClick={() => router.push("/profile")}
              className="text-orange-600 font-medium"
            >
              Add Address
            </button>
          </div>
        ) : (
          addresses.map((address) => (
            <label
              key={address._id}
              className={`block border rounded-xl p-4 cursor-pointer ${
                selectedAddress === address._id
                  ? "border-orange-600 bg-orange-50"
                  : "border-gray-200"
              }`}
            >
              <div className="flex gap-3">
                <input
                  type="radio"
                  name="address"
                  checked={selectedAddress === address._id}
                  onChange={() => setSelectedAddress(address._id)}
                />

                <div>
                  <p className="font-semibold">
                    {address.label}

                    {address.isDefault && (
                      <span className="text-xs text-green-600 ml-2">
                        Default
                      </span>
                    )}
                  </p>

                  <p className="text-sm text-gray-600">
                    {address.line1}
                  </p>

                  {address.landmark && (
                    <p className="text-sm text-gray-500">
                      {address.landmark}
                    </p>
                  )}
                </div>
              </div>
            </label>
          ))
        )}
      </section>

      {/* Order Note */}
      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3">
          Special Instructions
        </h2>

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Less spicy, extra sauce, etc."
          rows={3}
          className="w-full border rounded-xl p-3 outline-none focus:ring-2 focus:ring-orange-500"
        />
      </section>

      {/* Summary */}
      <section className="border rounded-xl p-5 space-y-4">

        <div className="flex justify-between">
          <span>Total Items</span>
          <span>{items.reduce((sum, item) => sum + item.qty, 0)}</span>
        </div>

        <div className="flex justify-between font-bold text-xl">
          <span>Subtotal</span>
          <span>₹{subtotal}</span>
        </div>

        <p className="text-xs text-gray-500">
          Final pricing is calculated by the server.
        </p>

        <button
          onClick={handlePlaceOrder}
          disabled={
            placingOrder ||
            items.length === 0 ||
            addresses.length === 0 ||
            !selectedAddress
          }
          className="w-full bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-xl font-semibold disabled:opacity-50"
        >
          {placingOrder
            ? "Placing Order..."
            : "Place Order"}
        </button>

      </section>
    </div>
  );
}
