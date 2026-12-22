"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ownerAPI } from "@/lib/axios";
import { categoryMeta, formatDateTime, formatINR } from "@/lib/format";
import OwnerShell from "@/components/owner/OwnerShell";
import Spinner from "@/components/ui/Spinner";
import ErrorText from "@/components/ui/ErrorText";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";

/**
 * Custom orders feed: three states — Pending → Served → Cash Collected.
 * Tap the check to advance one step; Undo steps back one.
 * Builder row order: Category → Menu item → Size chips (only when the
 * item has sizes like Half/Full) → Quantity stepper → + Add more →
 * Delivery fee → Total breakdown. Nothing else.
 */
const STEPS = [
  ["pending", "Pending"],
  ["served", "Served"],
  ["cash_collected", "Cash Collected"],
];
const stepIndex = (o) => {
  const s = o.status === "completed" ? "cash_collected" : o.status; // legacy
  return Math.max(0, STEPS.findIndex(([k]) => k === s));
};

export default function CustomOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [menu, setMenu] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [builderOpen, setBuilderOpen] = useState(false);
  const [togglingId, setTogglingId] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await ownerAPI.getCustomOrders({ limit: 50 });
      setOrders(data.orders || []);
      setError("");
    } catch (err) {
      setError(err.message || "Could not load custom orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Top-bar + button lands here with ?new=1 → open the builder straight away.
      if (!cancelled && new URLSearchParams(window.location.search).get("new") === "1") {
        setBuilderOpen(true);
      }
      await load();
    })();
    ownerAPI.getMenu().then(({ data }) => { if (!cancelled) setMenu(data.items || []); }).catch(() => {});
    return () => { cancelled = true; };
  }, [load]);

  const move = async (order, dir) => {
    const idx = stepIndex(order);
    const next = STEPS[idx + dir]?.[0];
    if (!next) return;
    setTogglingId(order._id);
    setOrders((list) => list.map((o) => (o._id === order._id ? { ...o, status: next } : o)));
    try {
      const { data } = await ownerAPI.updateCustomOrderStatus(order._id, next);
      setOrders((list) => list.map((o) => (o._id === order._id ? data.order : o)));
    } catch (err) {
      setOrders((list) => list.map((o) => (o._id === order._id ? order : o)));
      setError(err.message || "Could not update the order.");
    } finally {
      setTogglingId("");
    }
  };

  const shown = orders.filter((o) => filter === "all" || STEPS[stepIndex(o)][0] === filter);
  const countFor = (key) => orders.filter((o) => STEPS[stepIndex(o)][0] === key).length;

  return (
    <OwnerShell
      title="Custom Orders ✏️"
      subtitle="Today's shop day only — Pending → Served → Cash Collected. Older orders are in History."
      actions={<Button onClick={() => setBuilderOpen(true)}>+ Custom order</Button>}
    >
      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter custom orders">
        {[
          ["all", `All (${orders.length})`],
          ...STEPS.map(([key, label]) => [key, `${label} (${countFor(key)})`]),
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={`rounded-full px-4 py-2 font-semibold transition ${
              filter === key ? "bg-ink text-cream" : "border-2 border-ink/15 bg-paper text-ink/75 hover:border-flame"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4"><ErrorText>{error}</ErrorText></div>

      {loading ? (
        <Spinner label="Loading custom orders…" />
      ) : shown.length === 0 ? (
        <div className="mt-2 rounded-3xl border-2 border-dashed border-ink/20 bg-paper px-6 py-14 text-center">
          <p className="text-5xl" aria-hidden>✏️</p>
          <p className="mt-3 font-display text-xl font-bold">No {filter === "all" ? "" : `${filter} `}custom orders</p>
          <p className="mt-1 text-ink/60">Tap + Custom order to add one.</p>
          <Button className="mt-5" onClick={() => setBuilderOpen(true)}>+ Custom order</Button>
        </div>
      ) : (
        <ul className="mt-2 space-y-3">
          {shown.map((order) => {
            const idx = stepIndex(order);
            const done = idx === STEPS.length - 1;
            return (
              <li
                key={order._id}
                className={`rounded-3xl border border-ink/10 bg-paper p-4 shadow-[0_10px_30px_-20px_rgba(23,19,16,0.4)] ${done ? "opacity-70" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    aria-label={`${order.orderNumber}: ${done ? "Cash Collected" : `mark ${STEPS[idx + 1][1]}`}`}
                    disabled={done || togglingId === order._id}
                    onClick={() => move(order, 1)}
                    className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 text-lg font-extrabold transition disabled:opacity-70 ${
                      done ? "border-leaf bg-leaf text-white" : idx === 1 ? "border-flame bg-flame text-white" : "border-ink/30 text-transparent hover:border-flame"
                    }`}
                  >
                    ✓
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide ${done ? "bg-green-100 text-green-800" : idx === 1 ? "bg-orange-100 text-orange-800" : "bg-amber-100 text-amber-800"}`}>
                        {STEPS[idx][1]}
                      </span>
                      <span className="text-sm font-semibold text-ink/60">
                        {order.orderNumber} · {formatDateTime(order.createdAt)}
                      </span>
                    </p>
                    <p className={`mt-1.5 font-semibold ${done ? "line-through decoration-ink/40" : ""}`}>
                      {order.items?.map((i) => `${i.name}${i.variantLabel && i.variantLabel !== "Regular" ? ` · ${i.variantLabel}` : ""} ×${i.qty}`).join(", ")}
                    </p>
                    {order.deliveryFee > 0 && (
                      <p className="mt-0.5 text-sm text-ink/60">Delivery fee {formatINR(order.deliveryFee)}</p>
                    )}
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1" aria-label={`Status: ${STEPS[idx][1]}`}>
                      {STEPS.map(([key, label], i) => (
                        <span key={key} className="flex items-center gap-2">
                          <span className={`flex items-center gap-1 text-xs font-bold ${i <= idx ? "text-ink" : "text-ink/40"}`}>
                            <span className={`grid h-4 w-4 place-items-center rounded-full border text-[10px] ${i <= idx ? "border-leaf bg-leaf text-white" : "border-ink/30 text-transparent"}`}>✓</span>
                            {label}
                          </span>
                          {i < STEPS.length - 1 && <span className={`h-0.5 w-4 rounded ${i < idx ? "bg-leaf" : "bg-ink/15"}`} />}
                        </span>
                      ))}
                      {idx > 0 && (
                        <button type="button" disabled={togglingId === order._id} onClick={() => move(order, -1)}
                          className="ml-1 text-xs font-bold text-ink/50 underline underline-offset-2 hover:text-flame disabled:opacity-50">
                          Undo
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-display text-lg font-extrabold">{formatINR(order.total)}</p>
                    <p className="text-xs font-semibold text-ink/50">{done ? "Cash collected" : "Cash pending"}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <CustomOrderBuilder
        open={builderOpen}
        menu={menu}
        onClose={() => setBuilderOpen(false)}
        onCreated={(order) => {
          setOrders((list) => [order, ...list]);
          setBuilderOpen(false);
          setFilter("all");
        }}
      />
    </OwnerShell>
  );
}

let rowSeq = 0;
const blankRow = () => ({ key: `row-${++rowSeq}`, category: "", itemId: "", variantId: "", qty: 1 });

function CustomOrderBuilder({ open, menu, onClose, onCreated }) {
  const [rows, setRows] = useState(() => [blankRow()]);
  const [deliveryFee, setDeliveryFee] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const categories = useMemo(
    () => [...new Set(menu.map((m) => m.category).filter(Boolean))],
    [menu]
  );

  const rowItem = (row) => menu.find((m) => m._id === row.itemId);
  const rowVariant = (row) =>
    rowItem(row)?.variants?.find((v) => v._id === row.variantId) || rowItem(row)?.variants?.[0];

  const subtotal = rows.reduce((s, row) => {
    const variant = rowVariant(row);
    return variant ? s + variant.price * Math.max(1, Number(row.qty) || 1) : s;
  }, 0);
  const total = subtotal + (Number(deliveryFee) || 0);

  const patchRow = (key, patch) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const submit = async (e) => {
    e.preventDefault();
    if (rows.some((r) => !r.itemId || !rowVariant(r))) {
      return setError("Select a category and menu item in every row.");
    }
    setSaving(true);
    setError("");
    try {
      const { data } = await ownerAPI.createCustomOrder({
        items: rows.map((r) => ({
          menuItem: r.itemId,
          variantId: rowVariant(r)._id,
          qty: Math.max(1, Number(r.qty) || 1),
        })),
        deliveryFee: Number(deliveryFee) || 0,
      });
      setRows([blankRow()]);
      setDeliveryFee("");
      onCreated(data.order);
    } catch (err) {
      setError(err.errors?.[0]?.message || err.message || "Could not create the custom order.");
    } finally {
      setSaving(false);
    }
  };

  const selectClass = "w-full rounded-xl border-2 border-ink/15 bg-paper px-3.5 py-2.5 outline-none transition focus:border-flame";

  return (
    <Modal open={open} onClose={onClose} title="+ Custom order" wide>
      <form onSubmit={submit} className="space-y-4">
        {rows.map((row, index) => {
          const item = rowItem(row);
          const itemsInCategory = menu.filter((m) => m.category === row.category);
          return (
            <div key={row.key} className="rounded-2xl border border-ink/10 p-3">
              <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold">Category</span>
                  <select
                    aria-label={`Row ${index + 1} category`}
                    className={selectClass}
                    value={row.category}
                    onChange={(e) => patchRow(row.key, { category: e.target.value, itemId: "", variantId: "" })}
                  >
                    <option value="">Select category…</option>
                    {categories.map((c) => (
                      <option key={c} value={c}>{categoryMeta(c).emoji} {c}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold">Menu item</span>
                  <select
                    aria-label={`Row ${index + 1} menu item`}
                    className={selectClass}
                    value={row.itemId}
                    disabled={!row.category}
                    onChange={(e) => {
                      const picked = menu.find((m) => m._id === e.target.value);
                      patchRow(row.key, { itemId: e.target.value, variantId: picked?.variants?.[0]?._id || "" });
                    }}
                  >
                    <option value="">Select item…</option>
                    {itemsInCategory.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name}{m.isAvailable === false ? " (unavailable)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  aria-label={`Remove row ${index + 1}`}
                  disabled={rows.length === 1}
                  onClick={() => setRows((rs) => rs.filter((r) => r.key !== row.key))}
                  className="pb-2.5 font-bold text-red-600 hover:underline disabled:opacity-30"
                >
                  ✕
                </button>
              </div>

              {item?.variants?.length > 1 && (
                <div className="mt-3">
                  <span className="mb-1.5 block text-sm font-semibold">Size</span>
                  <div className="flex flex-wrap gap-2" role="group" aria-label={`Row ${index + 1} size`}>
                    {item.variants.map((v) => {
                      const selected = rowVariant(row)?._id === v._id;
                      return (
                        <button
                          key={v._id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => patchRow(row.key, { variantId: v._id })}
                          className={`rounded-full px-4 py-2 text-sm font-bold transition ${
                            selected
                              ? "bg-ink text-cream"
                              : "border-2 border-ink/15 bg-paper text-ink/75 hover:border-flame"
                          }`}
                        >
                          {v.label} · {formatINR(v.price)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-3 flex items-center gap-3">
                <span className="text-sm font-semibold">Quantity</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Decrease row ${index + 1} quantity`}
                    disabled={(Number(row.qty) || 1) <= 1}
                    onClick={() => patchRow(row.key, { qty: Math.max(1, (Number(row.qty) || 1) - 1) })}
                    className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink/15 font-extrabold transition hover:border-flame disabled:opacity-30"
                  >
                    −
                  </button>
                  <span className="w-8 text-center font-display text-lg font-extrabold" aria-label={`Row ${index + 1} quantity`}>
                    {Math.max(1, Number(row.qty) || 1)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase row ${index + 1} quantity`}
                    disabled={(Number(row.qty) || 1) >= 20}
                    onClick={() => patchRow(row.key, { qty: Math.min(20, (Number(row.qty) || 1) + 1) })}
                    className="grid h-9 w-9 place-items-center rounded-full border-2 border-ink/15 font-extrabold transition hover:border-flame disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
                {rowVariant(row) && (
                  <span className="ml-auto text-sm font-semibold text-ink/60">
                    {formatINR(rowVariant(row).price)} × {Math.max(1, Number(row.qty) || 1)} ={" "}
                    <span className="font-extrabold text-ink">
                      {formatINR(rowVariant(row).price * Math.max(1, Number(row.qty) || 1))}
                    </span>
                  </span>
                )}
              </div>
            </div>
          );
        })}

        <Button variant="outline" onClick={() => setRows((rs) => [...rs, blankRow()])}>
          + Add more
        </Button>

        <Input
          label="Delivery fee ₹"
          type="number" min="0" value={deliveryFee}
          onChange={(e) => setDeliveryFee(e.target.value)}
        />

        <div className="space-y-1 rounded-2xl bg-ink/5 px-4 py-3 text-sm font-semibold">
          <p className="flex justify-between"><span>Items subtotal</span><span>{formatINR(subtotal)}</span></p>
          <p className="flex justify-between"><span>Delivery fee</span><span>{formatINR(Number(deliveryFee) || 0)}</span></p>
          <p className="flex justify-between border-t border-ink/10 pt-1.5 font-display text-lg font-extrabold">
            <span>Total · Cash</span><span>{formatINR(total)}</span>
          </p>
        </div>

        <ErrorText>{error}</ErrorText>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button type="submit" loading={saving} className="px-6 py-3">Create Pending order</Button>
        </div>
      </form>
    </Modal>
  );
}
