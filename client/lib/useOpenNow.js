"use client";

import { useSyncExternalStore } from "react";
import { isOpenNow } from "./format";
import { configAPI } from "./axios";

// Owner settings (manual Open/Closed toggle + hours) come from
// GET /api/config; until it loads we fall back to 11 AM–10 PM IST.
// Server enforces the same rules on order creation regardless.
let shop = null;
let fetching = false;
const listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn());
}

function refreshShop() {
  if (fetching) return;
  fetching = true;
  configAPI
    .getConfig()
    .then(({ data }) => {
      shop = data.shop || null;
      notify();
    })
    .catch(() => {})
    .finally(() => {
      fetching = false;
    });
}

function subscribe(onChange) {
  listeners.add(onChange);
  refreshShop();
  const t = setInterval(() => {
    refreshShop();
    onChange();
  }, 60_000);
  return () => {
    listeners.delete(onChange);
    clearInterval(t);
  };
}

/** Live open/closed state (settings-aware), updates every minute. */
export function useOpenNow() {
  return useSyncExternalStore(
    subscribe,
    () => isOpenNow(new Date(), shop),
    () => true
  );
}
