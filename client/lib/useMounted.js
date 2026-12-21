"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False during SSR and the first (hydration) client render, true after.
 * Use to gate UI that depends on client-only state (auth session, cart
 * from localStorage, current time) so the hydration render always matches
 * the server HTML — even inside a Suspense boundary that hydrates after
 * context providers have already resolved their effects.
 */
export function useMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
