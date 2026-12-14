
"use client";

import { useEffect, useState } from "react";
import { menuAPI } from "@/lib/axios";

import MenuCategory from "@/components/menu/MenuCategory";
import Spinner from "@/components/ui/Spinner";
import ErrorText from "@/components/ui/ErrorText";

export default function MenuPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const { data } = await menuAPI.getMenu();
        setCategories(data.categories || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMenu();
  }, []);

  if (loading) return <Spinner />;

  if (error) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <ErrorText>{error}</ErrorText>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-12">
      <div>
        <h1 className="text-4xl font-bold">
          Our Menu
        </h1>

        <p className="text-gray-500 mt-2">
          Explore our food and choose your favourites.
        </p>
      </div>

      {categories.map((category) => (
        <MenuCategory
          key={category.name}
          category={category}
        />
      ))}

      {categories.length === 0 && (
        <p>No menu items available.</p>
      )}
    </div>
  );
}
