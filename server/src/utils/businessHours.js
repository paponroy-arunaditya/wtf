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

// settings (optional): { isOpen, openHour, closeHour } from ShopSettings.
// Defaults are the 11 AM–10 PM rule; the owner's manual Closed toggle
// (isOpen=false) blocks ordering even inside hours.
export function isOpenAt(date = new Date(), settings = null) {
  if (settings && settings.isOpen === false) return false;
  const open = Number.isInteger(settings?.openHour) ? settings.openHour : OPEN_HOUR;
  const close = Number.isInteger(settings?.closeHour) ? settings.closeHour : CLOSE_HOUR;
  const hour = kolkataHour(date);
  return hour >= open && hour < close;
}

/**
 * Start of the current shop day: today's opening time in IST
 * (settings.openHour, default 11:00 Asia/Kolkata). Before opening,
 * the current shop day started at YESTERDAY's opening, so late orders
 * from the previous session don't vanish from today's tabs.
 */
export function businessDayStart(date = new Date(), settings = null) {
  const open = Number.isInteger(settings?.openHour) ? settings.openHour : OPEN_HOUR;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  // IST midnight = 18:30 UTC the previous day; opening = midnight + openHour.
  let start = new Date(
    Date.UTC(get("year"), get("month") - 1, get("day")) - 5.5 * 3600e3 + open * 3600e3
  );
  if (date.getTime() < start.getTime()) start = new Date(start.getTime() - 24 * 3600e3);
  return start;
}

const hourLabel = (h) =>
  h === 0 || h === 24 ? "12 AM" : h === 12 ? "12 PM" : h < 12 ? `${h} AM` : `${h - 12} PM`;

export function assertOpen(date = new Date(), settings = null) {
  if (settings && settings.isOpen === false) {
    throw new ApiError(400, "WTF is closed right now — the shop has paused ordering.");
  }
  if (!isOpenAt(date, settings)) {
    const open = Number.isInteger(settings?.openHour) ? settings.openHour : OPEN_HOUR;
    const close = Number.isInteger(settings?.closeHour) ? settings.closeHour : CLOSE_HOUR;
    throw new ApiError(
      400,
      `WTF is closed right now. We take orders between ${hourLabel(open)} and ${hourLabel(close)}.`
    );
  }
}
