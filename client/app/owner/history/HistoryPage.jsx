"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ownerAPI } from "@/lib/axios";
import { formatDateTime, formatINR, statusLabel } from "@/lib/format";
import OwnerShell from "@/components/owner/OwnerShell";
import { useMounted } from "@/lib/useMounted";
import Spinner from "@/components/ui/Spinner";
import ErrorText from "@/components/ui/ErrorText";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

/**
 * History: every order ever — custom orders AND customer orders from
 * the client dashboard, unified newest-first, read-only. Today's tabs
 * stay clean; everything older lives here.
 */
const TYPES = [
  { key: "all", label: "All" },
  { key: "custom", label: "✏️ Custom" },
  { key: "customer", label: "🧾 Customer" },
];
const PAGE_SIZE = 20;

const entryStatus = (e) =>
  e.type === "custom"
    ? { pending: "Pending", served: "Served", cash_collected: "Cash Collected" }[e.status] || e.status
    : statusLabel(e.status);

const istTodayKey = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
const shiftMonth = (month, delta) => {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
const monthLabel = (month) => {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, 1)));
};

const dayLabel = (iso) =>
  new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric",
  }).format(new Date(iso));

export default function HistoryPage() {
  const [type, setType] = useState("all");
  const [q, setQ] = useState("");
  const [entries, setEntries] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const mounted = useMounted();
  // Reading "today" during prerender bails out of static rendering
  // (cacheComponents), so derive the current month only after mount.
  const [monthOverride, setMonth] = useState(null);
  const month = monthOverride || (mounted ? istTodayKey().slice(0, 7) : null);
  const [calendar, setCalendar] = useState({ days: [], monthIncome: 0 });
  const [selectedDate, setSelectedDate] = useState(null);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const load = useCallback(async (nextType, nextQ, offset = 0, date = null) => {
    const req = ++requestRef.current;
    try {
      const { data } = await ownerAPI.getHistory({
        type: nextType, q: nextQ.trim(), limit: PAGE_SIZE, offset,
        date: date || undefined,
      });
      if (requestRef.current !== req) return;
      const fetched = data.entries || [];
      setEntries((list) => (offset === 0 ? fetched : [...list, ...fetched]));
      setHasMore(!!data.pagination?.hasMore);
      setError("");
    } catch (err) {
      if (requestRef.current === req) setError(err.message || "Could not load history.");
    } finally {
      if (requestRef.current === req) {
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(type, q, 0, selectedDate), q ? 350 : 0);
    return () => clearTimeout(t);
  }, [type, q, selectedDate, load]);

  useEffect(() => {
    if (!month) return;
    let live = true;
    ownerAPI.getHistoryCalendar(month)
      .then(({ data }) => { if (live) setCalendar(data); })
      .catch(() => { if (live) setCalendar({ days: [], monthIncome: 0 }); });
    return () => { live = false; };
  }, [month]);

  const switchType = (key) => {
    if (key === type) return;
    setLoading(true);
    setEntries([]);
    setHasMore(false);
    setType(key);
  };

  if (!mounted || !month) {
    return (
      <OwnerShell title="History 🕘" subtitle="Daily income calendar + every order ever.">
        <Spinner label="Loading history…" />
      </OwnerShell>
    );
  }
  const incomeByDate = Object.fromEntries((calendar.days || []).map((d) => [d.date, d]));
  const maxIncome = Math.max(1, ...(calendar.days || []).map((d) => d.income || 0));
  const [calYear, calMonth] = month.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(calYear, calMonth - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(calYear, calMonth, 0)).getUTCDate();
  const todayKey = istTodayKey();
  const selectedDay = selectedDate ? incomeByDate[selectedDate] : null;
  const pickDate = (key) => {
    setLoading(true);
    setEntries([]);
    setHasMore(false);
    setSelectedDate((cur) => (cur === key ? null : key));
  };

  const rows = entries.map((e, i) => ({
    entry: e,
    day: dayLabel(e.createdAt),
    showDay: i === 0 || dayLabel(entries[i - 1].createdAt) !== dayLabel(e.createdAt),
  }));
  return (
    <OwnerShell
      title="History 🕘"
      subtitle="Daily income calendar + every order ever — custom and customer."
    >
      <section aria-label="Daily income calendar" className="mt-5 rounded-3xl border border-ink/10 bg-paper p-4 shadow-sm sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}
            className="rounded-full border-2 border-ink/15 px-3 py-1 font-extrabold hover:border-flame">‹</button>
          <h2 className="text-center font-display text-lg font-extrabold">
            {monthLabel(month)}
            <span className="block text-sm font-bold text-ink/55">Income {formatINR(calendar.monthIncome || 0)}</span>
          </h2>
          <button type="button" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}
            className="rounded-full border-2 border-ink/15 px-3 py-1 font-extrabold hover:border-flame">›</button>
        </div>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-extrabold uppercase tracking-wide text-ink/45">
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => <span key={d}>{d}</span>)}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: firstWeekday }).map((_, i) => <span key={`blank-${i}`} />)}
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
            const key = `${month}-${String(day).padStart(2, "0")}`;
            const info = incomeByDate[key];
            const heat = info ? 0.12 + 0.55 * (info.income / maxIncome) : 0;
            const selected = selectedDate === key;
            return (
              <button key={key} type="button" onClick={() => pickDate(key)}
                aria-pressed={selected} aria-label={`${key}${info ? ` income ${formatINR(info.income)}` : ""}`}
                className={`min-h-14 rounded-2xl px-1 py-1.5 text-center transition ${
                  selected ? "bg-flame text-white" : "hover:outline hover:outline-2 hover:outline-flame"
                } ${key === todayKey && !selected ? "outline outline-2 outline-ink/40" : ""}`}
                style={selected ? undefined : { backgroundColor: `rgba(240,78,18,${heat})` }}>
                <span className="block font-display text-sm font-extrabold">{day}</span>
                {info && (
                  <span className={`block truncate text-[11px] font-bold ${selected ? "text-white" : "text-ink/70"}`}>
                    {formatINR(info.income)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {selectedDate && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-ink/5 px-4 py-3 text-sm">
            <p>
              <strong>{dayLabel(`${selectedDate}T12:00:00+05:30`)}</strong>
              {" · Income "}<strong>{formatINR(selectedDay?.income || 0)}</strong>
              {` · ${selectedDay?.orders || 0} paid orders`}
              {` · ✏️ Custom ${selectedDay?.customOrders || 0} (${formatINR(selectedDay?.customIncome || 0)})`}
              {` · 🧾 Customer ${selectedDay?.customerOrders || 0} (${formatINR(selectedDay?.customerIncome || 0)})`}
            </p>
            <button type="button" onClick={() => pickDate(selectedDate)}
              className="rounded-full border-2 border-ink/15 bg-paper px-3 py-1 font-bold hover:border-flame">
              All dates
            </button>
          </div>
        )}
      </section>

      <div className="mt-5 flex flex-wrap items-center gap-2" role="tablist" aria-label="History type">
        {TYPES.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={type === t.key}
            onClick={() => switchType(t.key)}
            className={`shrink-0 rounded-full px-4 py-2 font-semibold transition ${
              type === t.key
                ? "bg-flame text-white shadow-[0_8px_18px_-8px_rgba(240,78,18,0.9)]"
                : "border-2 border-ink/15 bg-paper text-ink/75 hover:border-flame hover:text-ink"
            }`}
          >
            {t.label}
          </button>
        ))}
        <div className="min-w-52 flex-1 sm:max-w-xs">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order no. / name / phone"
            aria-label="Search history"
          />
        </div>
      </div>

      <ErrorText>{error}</ErrorText>

      {loading ? (
        <Spinner label="Loading history…" />
      ) : entries.length === 0 ? (
        <div className="mt-8 rounded-3xl border-2 border-dashed border-ink/15 bg-paper px-6 py-14 text-center">
          <p className="text-5xl" aria-hidden>🕘</p>
          <h2 className="mt-3 font-display text-2xl font-extrabold">No orders in history</h2>
          <p className="mt-1 text-ink/60">
            {q ? "Nothing matches that search." : "Custom and customer orders will be stored here."}
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {rows.map(({ entry: e, day, showDay }) => {
            return (
              <div key={`${e.type}-${e.id}`}>
                {showDay && (
                  <h2 className="mb-2 mt-5 font-display text-sm font-extrabold uppercase tracking-wide text-ink/50">
                    {day}
                  </h2>
                )}
                <article className="rounded-3xl border border-ink/10 bg-paper p-4 shadow-sm sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                            e.type === "custom" ? "bg-amber-glow/25 text-ink" : "bg-flame/10 text-flame-dark"
                          }`}
                        >
                          {e.type === "custom" ? "✏️ Custom" : "🧾 Customer"}
                        </span>
                        <span className="font-bold">{e.orderNumber}</span>
                        <span className="rounded-full bg-ink/5 px-2.5 py-0.5 text-xs font-bold text-ink/70">
                          {entryStatus(e)}
                        </span>
                      </p>
                      <p className="mt-1 text-sm text-ink/60">
                        {formatDateTime(e.createdAt)} IST
                        {e.customerName ? ` · ${e.customerName}` : ""}
                        {e.whatsappNumber ? ` · ${e.whatsappNumber}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-lg font-extrabold">{formatINR(e.total)}</p>
                      <p className="text-sm text-ink/60">Delivery fee {formatINR(e.deliveryFee)}</p>
                    </div>
                  </div>
                  <ul className="mt-3 space-y-1 text-sm">
                    {(e.items || []).map((item, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span>
                          {item.name}
                          {item.variantLabel && item.variantLabel !== "Regular"
                            ? ` · ${item.variantLabel}`
                            : ""}{" "}
                          ×{item.qty}
                        </span>
                        <span className="text-ink/60">{formatINR(item.price * item.qty)}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </div>
            );
          })}
          {hasMore && (
            <div className="pt-2 text-center">
              <Button
                variant="outline"
                disabled={loadingMore}
                onClick={() => {
                  setLoadingMore(true);
                  load(type, q, entries.length, selectedDate);
                }}
              >
                {loadingMore ? "Loading…" : "Load more"}
              </Button>
            </div>
          )}
        </div>
      )}
    </OwnerShell>
  );
}
