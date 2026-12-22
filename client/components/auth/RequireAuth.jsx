"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Spinner from "@/components/ui/Spinner";
import Button from "@/components/ui/Button";
import { useMounted } from "@/lib/useMounted";

export default function RequireAuth({ children }) {
  const { customer, loading } = useAuth();
  const router = useRouter();
  const mounted = useMounted();
  // Owner mode has no customer system: /orders, /profile, /checkout
  // bounce to the owner dashboard instead of showing customer UI.
  useEffect(() => {
    if (mounted && !loading && customer?.isOwner) router.replace("/owner");
  }, [mounted, loading, customer, router]);
  if (!mounted || loading || customer?.isOwner) return <Spinner label="Checking your session…" />;
  if (!customer) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-6xl" aria-hidden>🔐</p>
        <h1 className="mt-4 font-display text-3xl font-extrabold">Login to continue</h1>
        <p className="mt-2 text-ink/65">Your orders, addresses and profile live behind a quick email OTP.</p>
        <Link href="/auth">
          <Button className="mt-6 px-8 py-3.5">Login / Sign up</Button>
        </Link>
      </div>
    );
  }
  return children;
}
