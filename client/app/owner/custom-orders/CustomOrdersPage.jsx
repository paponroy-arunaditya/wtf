"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ownerAPI } from "@/lib/axios";
import { formatDateTime, formatINR } from "@/lib/format";
import OwnerShell from "@/components/owner/OwnerShell";
import Spinner from "@/components/ui/Spinner";
import ErrorText from "@/components/ui/ErrorText";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";

const SOURCES = [
  ["walk_in", "Walk-in"],
  ["phone", "Phone"],
  ["whatsapp", "WhatsApp"],
  ["delivery", "Delivery"],
];
const sourceLabel = (s) => SOURCES.find(([k]) => k === s)?.[1] || s;

/**
 * Custom orders feed: owner-created (walk-in/phone/WhatsApp) orders with
 * ONE check only — Pending or Completed. Tap the check to complete,
 * tap again to reopen. No previous-order list, no tracking pipeline.
 */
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

  const toggle = async (order) => {
    const next = order.status === "pending" ? "completed" : "pending";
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

  const shown = orders.filter((o) => filter === "all" || o.status === filter);
  const pendingCount = orders.filter((o) => o.status === "pending").length;

  return (
    <OwnerShell
      title="Custom Orders ✏️"
      subtitle="Walk-in, phone and WhatsApp orders — one check: Pending or Completed."
      actions={<Button onClick={() => setBuilderOpen(true)}>+ Custom order</Button>}
    >
      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter custom orders">
        {[
          ["all", `All (${orders.length})`],
          ["pending", `Pending (${pendingCount})`],
          ["completed", `Completed (${orders.length - pendingCount})`],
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
          <p className="mt-1 text-ink/60">Tap + Custom order to add a walk-in, phone or WhatsApp order.</p>
          <Button className="mt-5" onClick={() => setBuilderOpen(true)}>+ Custom order</Button>
        </div>
      ) : (
        <ul className="mt-2 space-y-3">
          {shown.map((order) => {
            const done = order.status === "completed";
            return (
              <li
                key={order._id}
                className={`rounded-3xl border border-ink/10 bg-paper p-4 shadow-[0_10px_30px_-20px_rgba(23,19,16,0.4)] ${done ? "opacity-70" : ""}`}
              >
                <div className="flex items-start gap-3">
                  {/* The one check */}
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    aria-label={`${order.orderNumber}: mark ${done ? "Pending" : "Completed"}`}
                    disabled={togglingId === order._id}
                    onClick={() => toggle(order)}
                    className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 text-lg font-extrabold transition disabled:opacity-50 ${
                      done ? "border-leaf bg-leaf text-white" : "border-ink/30 text-transparent hover:border-flame"
                    }`}
                  >
                    ✓
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide ${done ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                        {done ? "Completed" : "Pending"}
                      </span>
                      <span className="text-sm font-semibold text-ink/60">
                        {sourceLabel(order.source)} · {order.orderNumber} · {formatDateTime(order.createdAt)}
                      </span>
                    </p>
                    <p className={`mt-1.5 font-semibold ${done ? "line-through decoration-ink/40" : ""}`}>
                      {order.items?.map((i) => `${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ""} ×${i.qty}`).join(", ")}
                    </p>
                    {(order.customerName || order.customerPhone || order.note) && (
                      <p className="mt-0.5 text-sm text-ink/60">
                        {[order.customerName, order.customerPhone, order.note].filter(Boolean).join(" · ")}
                      </p>
                    )}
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

function CustomOrderBuilder({ open, menu, onClose, onCreated }) {
  const [source, setSource] = useState("walk_in");
  const [lines, setLines] = useState([]);
  const [pick, setPick] = useState({ itemId: "", variantId: "", qty: 1 });
  const [custom, setCustom] = useState({ name: "", price: "", qty: 1 });
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [note, setNote] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("");
  const [discount, setDiscount] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const pickItem = menu.find((m) => m._id === pick.itemId);
  const subtotal = useMemo(() => lines.reduce((s, l) => s + l.price * l.qty, 0), [lines]);
  const total = subtotal + (Number(deliveryFee) || 0) - (Number(discount) || 0);

  const addMenuLine = () => {
    const variant = pickItem?.variants?.find((v) => v._id === pick.variantId) || pickItem?.variants?.[0];
    if (!pickItem || !variant) return setError("Pick a menu item first.");
    setError("");
    setLines((ls) => [...ls, {
      key: `${pickItem._id}-${variant._id}-${Date.now()}`,
      menuItem: pickItem._id, variantId: variant._id,
      name: pickItem.name, variantLabel: variant.label,
      price: variant.price, qty: Math.max(1, Number(pick.qty) || 1),
    }]);
  };

  const addCustomLine = () => {
    if (!custom.name.trim() || !(Number(custom.price) >= 0) || custom.price === "") {
      return setError("Custom item needs a name and price.");
    }
    setError("");
    setLines((ls) => [...ls, {
      key: `custom-${Date.now()}`,
      name: custom.name.trim(), variantLabel: "Custom",
      price: Number(custom.price), qty: Math.max(1, Number(custom.qty) || 1),
    }]);
    setCustom({ name: "", price: "", qty: 1 });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (lines.length === 0) return setError("Add at least one item.");
    setSaving(true);
    setError("");
    try {
      const { data } = await ownerAPI.createCustomOrder({
        source,
        items: lines.map((l) =>
          l.menuItem
            ? { menuItem: l.menuItem, variantId: l.variantId, qty: l.qty }
            : { name: l.name, price: l.price, qty: l.qty }
        ),
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        note: note.trim() || undefined,
        deliveryFee: Number(deliveryFee) || 0,
        discount: Number(discount) || 0,
      });
      setLines([]);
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
      <form onSubmit={submit} className="space-y-5">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Order source">
          {SOURCES.map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={source === key}
              onClick={() => setSource(key)}
              className={`rounded-full px-4 py-2 font-semibold transition ${
                source === key ? "bg-flame text-white" : "border-2 border-ink/15 bg-paper text-ink/75 hover:border-flame"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <section aria-label="Add menu item" className="space-y-2">
          <h3 className="font-display font-bold">From the menu</h3>
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_80px_auto]">
            <select aria-label="Menu item" className={selectClass} value={pick.itemId}
              onChange={(e) => {
                const item = menu.find((m) => m._id === e.target.value);
                setPick({ itemId: e.target.value, variantId: item?.variants?.[0]?._id || "", qty: pick.qty });
              }}>
              <option value="">Select item…</option>
              {menu.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name}{m.isAvailable === false ? " (unavailable)" : ""}
                </option>
              ))}
            </select>
            <select aria-label="Variant" className={selectClass} value={pick.variantId}
              onChange={(e) => setPick({ ...pick, variantId: e.target.value })}>
              {(pickItem?.variants || []).map((v) => (
                <option key={v._id} value={v._id}>{v.label} · {formatINR(v.price)}</option>
              ))}
            </select>
            <Input aria-label="Quantity" type="number" min="1" max="20" value={pick.qty}
              onChange={(e) => setPick({ ...pick, qty: e.target.value })} />
            <Button variant="outline" onClick={addMenuLine}>Add</Button>
          </div>
        </section>

        <section aria-label="Add custom item" className="space-y-2">
          <h3 className="font-display font-bold">One-off custom item</h3>
          <div className="grid gap-2 sm:grid-cols-[1fr_110px_80px_auto]">
            <Input aria-label="Custom item name" placeholder="Item name" value={custom.name}
              onChange={(e) => setCustom({ ...custom, name: e.target.value })} />
            <Input aria-label="Custom item price" type="number" min="0" placeholder="₹ price" value={custom.price}
              onChange={(e) => setCustom({ ...custom, price: e.target.value })} />
            <Input aria-label="Custom item quantity" type="number" min="1" max="20" value={custom.qty}
              onChange={(e) => setCustom({ ...custom, qty: e.target.value })} />
            <Button variant="outline" onClick={addCustomLine}>Add</Button>
          </div>
        </section>

        {lines.length > 0 && (
          <ul className="space-y-2 rounded-2xl bg-ink/5 p-4" aria-label="Order items">
            {lines.map((l) => (
              <li key={l.key} className="flex items-center justify-between gap-3 font-semibold">
                <span>{l.name}{l.variantLabel ? ` (${l.variantLabel})` : ""} ×{l.qty}</span>
                <span className="flex items-center gap-3">
                  {formatINR(l.price * l.qty)}
                  <button type="button" aria-label={`Remove ${l.name}`}
                    onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
                    className="text-red-600 hover:underline">✕</button>
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Customer name (optional)" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          <Input label="Phone (optional)" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
          <Input label="Delivery fee ₹ (optional)" type="number" min="0" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} />
          <Input label="Discount ₹ (optional)" type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </div>
        <Input label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />

        <ErrorText>{error}</ErrorText>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-display text-lg font-extrabold">
            Total {formatINR(Math.max(0, total))} <span className="text-sm font-semibold text-ink/55">· Cash</span>
          </p>
          <Button type="submit" loading={saving} className="px-6 py-3">Create Pending order</Button>
        </div>
      </form>
    </Modal>
  );
}
