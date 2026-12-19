"use client";

import { useSyncExternalStore } from "react";
import { isOpenNow } from "./format";

function subscribe(onChange) {
  const t = setInterval(onChange, 60_000);
  return () => clearInterval(t);
}

/** Live business-hours state (11 AM – 10 PM IST), updates every minute. */
export function useOpenNow() {
  return useSyncExternalStore(subscribe, () => isOpenNow(), () => true);
}
