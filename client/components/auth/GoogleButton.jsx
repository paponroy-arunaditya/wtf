"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";

/**
 * Google sign-in button. Renders only when NEXT_PUBLIC_GOOGLE_CLIENT_ID
 * is configured; the backend verifies the credential at /auth/customer/google.
 */
export default function GoogleButton({ onSuccess, onError }) {
  const { googleLogin } = useAuth();
  const holder = useRef(null);
  const [ready, setReady] = useState(false);
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      window.google?.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            const customer = await googleLogin(response.credential);
            onSuccess?.(customer);
          } catch (err) {
            onError?.(err.message || "Google sign-in failed.");
          }
        },
      });
      if (holder.current) {
        window.google?.accounts.id.renderButton(holder.current, {
          theme: "outline",
          size: "large",
          width: 320,
          text: "continue_with",
        });
        setReady(true);
      }
    };
    document.head.appendChild(script);
    return () => script.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  if (!clientId) return null;
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex w-full items-center gap-3 text-sm font-medium text-ink/45">
        <span className="h-px flex-1 bg-ink/15" /> or <span className="h-px flex-1 bg-ink/15" />
      </div>
      <div ref={holder} className={ready ? "" : "h-11"} />
    </div>
  );
}
