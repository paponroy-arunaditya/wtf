
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { orderAPI } from "@/lib/axios";
import { useAuth } from "@/context/AuthContext";

export default function OrderDetailsPage({ params }) {
  const router = useRouter();
  const { customer, loading } = useAuth();

  const [orderId, setOrderId] = useState(null);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    async function resolveParams() {
      const resolved = await params;
      setOrderId(resolved.id);
    }

    resolveParams();
  }, [params]);

  useEffect(() => {
    if (loading || !orderId) return;

    if (!customer) {
      router.replace("/auth");
      return;
    }

    async function fetchOrder() {
      try {
        const response = await orderAPI.getOrder(orderId);
        setOrder(response.data.order);
      } catch (err) {
        setError(err.message || "Unable to fetch order.");
      } finally {
        setFetching(false);
      }
    }

    fetchOrder();
  }, [orderId, customer, loading, router]);

  if (loading || fetching || !orderId) {
    return <p className="p-6">Loading order details...</p>;
  }

  if (error) {
    return <p className="p-6">{error}</p>;
  }

  if (!order) {
    return <p className="p-6">Order not found.</p>;
  }

  return (
    <main className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold">Order Details</h1>

      <p className="mt-4">Order ID: {order._id}</p>
      <p>Status: {order.status}</p>

      <h2 className="text-xl font-semibold mt-6">Items</h2>

      {order.items?.map((item, index) => (
        <div key={item._id || index} className="border-b py-3">
          <p>{item.name}</p>
          <p>Quantity: {item.qty}</p>
          <p>Price: ₹{item.price}</p>
        </div>
      ))}
    </main>
  );
}
