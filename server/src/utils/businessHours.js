import { ApiError } from "./ApiError.js";

// WTF business hours: 11:00 AM – 10:00 PM, Asia/Kolkata.
export const OPEN_HOUR = 11;
export const CLOSE_HOUR = 22;
export const TIME_ZONE = "Asia/Kolkata";

/** Current hour (0-23) in Kolkata for a given Date. */
export function kolkataHour(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "numeric",
    hourCycle: "h23",
  }).formatToParts(date);
  return Number(parts.find((p) => p.type === "hour")?.value ?? 0);
}

export function isOpenAt(date = new Date()) {
  const hour = kolkataHour(date);
  return hour >= OPEN_HOUR && hour < CLOSE_HOUR;
}

export function assertOpen(date = new Date()) {
  if (!isOpenAt(date)) {
    throw new ApiError(
      400,
      "WTF is closed right now. We take orders between 11 AM and 10 PM."
    );
  }
}
