"use client";

import { useState } from "react";
import { ownerAPI } from "@/lib/axios";
import { addressLine, formatDateTime, formatINR, statusLabel } from "@/lib/format";
import Button from "@/components/ui/Button";
import ErrorText from "@/components/ui/ErrorText";

const badgeClass = (status) =>
  ({
    pending: "bg-amber-100 text-amber-800",
    accepted: "bg-sky-100 text-sky-800",
    preparing: "bg-orange-100 text-orange-800",
    out_for_delivery: "bg-violet-100 text-violet-800",
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-700",
    rejected: "bg-red-100 text-red-700",
  })[status] || "bg-ink/10 text-ink";

// Next forward step per status (server validates the same transitions).
const NEXT_STEP = {
  pending: { status: "accepted", label: "✓ Accept order" },
  accepted: { status: "preparing", label: "🍳 Start preparing" },
  preparing: { status: "out_for_delivery", label: "🛵 Out for delivery" },
  out_for_delivery: { status: "delivered", label: "✅ Delivered · cash collected" },
};

function whatsappHref(number) {
  const digits = String(number || "").replace(/\D/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
}

/**
 * One order for the owner: customer, address, items, bill and the
 * action buttons valid for its current status. Calls onChanged with
 * the updated order after every successful action.
 */
export default function OwnerOrderCard({ order, onChanged }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  const customer = typeof order.customer === "object" && order.customer ? order.customer : null;
  const customerName = customer
    ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim() || "Customer"
    : "Customer";
  const whatsapp = order.whatsappNumber || customer?.whatsappNumber || "";
  const waHref = whatsappHref(whatsapp);
  const address = order.address || {};
  const addressText = [addressLine(address), address.landmark].filter(Boolean).join(" · ");
  const mapsHref =
    address.lat && address.lng
      ? `https://www.google.com/maps?q=${address.lat},${address.lng}`
      : null;
  const next = NEXT_STEP[order.status];
  const canReject = order.status === "pending" || order.status === "accepted";
  const paid = order.paymentStatus === "paid";

  const act = async (key, request) => {
    setBusy(key);
    setError("");
    try {
      const { data } = await request();
      setRejecting(false);
      setReason("");
      onChanged?.(data.order || order);
    } catch (err) {
      setError(err.errors?.[0]?.message || err.message || "Something went wrong.");
    } finally {
      setBusy("");
    }
  };

  return (
    <article className="rounded-3xl border border-ink/10 bg-paper p-5 shadow-[0_12px_30px_-22px_rgba(23,19,16,0.5)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold">{order.orderNumber}</h3>
          <p className="text-sm text-ink/55">{formatDateTime(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className={`rounded-full px-3 py-1 text-sm font-bold ${badgeClass(order.status)}`}>
            {statusLabel(order.status)}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-sm font-bold ${
              paid ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
            }`}
          >
            {paid ? "💵 Paid" : "💵 Cash pending"}
          </span>
        </div>
      </div>

      {/* Customer + address */}
      <div className="mt-3 space-y-1 text-[15px]">
        <p>
          <span className="font-bold">{customerName}</span>
          {customer?.email && <span className="text-ink/55"> · {customer.email}</span>}
        </p>
        {whatsapp && (
          <p className="text-ink/75">
            WhatsApp: <span className="font-semibold">{whatsapp}</span>
            {waHref && (
              <>
                {" · "}
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-leaf hover:underline"
                >
                  Message
                </a>
              </>
            )}
          </p>
        )}
        {addressText && (
          <p className="text-ink/75">
            📍 {address.label ? `${address.label} · ` : ""}
            {addressText}
            {mapsHref && (
              <>
                {" · "}
                <a
                  href={mapsHref}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-flame hover:underline"
                >
                  Open in Maps
                </a>
              </>
            )}
          </p>
        )}
        {order.note && <p className="text-ink/75">📝 {order.note}</p>}
        {order.status === "rejected" && order.rejectionReason && (
          <p className="text-red-700">Rejected: {order.rejectionReason}</p>
        )}
      </div>

      {/* Items + bill */}
      <ul className="mt-3 space-y-1 border-t border-dashed border-ink/15 pt-3 text-[15px]">
        {order.items?.map((i, idx) => (
          <li key={idx} className="flex justify-between gap-3">
            <span>
              {i.name}{" "}
              <span className="text-ink/50">
                {i.variantLabel ? `(${i.variantLabel}) ` : ""}× {i.qty}
              </span>
            </span>
            <span className="font-semibold">{formatINR(i.price * i.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-2 space-y-0.5 text-sm text-ink/65">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatINR(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Delivery fee</dt>
          <dd>{order.deliveryFee > 0 ? formatINR(order.deliveryFee) : "Free"}</dd>
        </div>
        <div className="flex justify-between border-t border-dashed border-ink/15 pt-1.5 text-base font-extrabold text-ink">
          <dt>Total (cash on delivery)</dt>
          <dd>{formatINR(order.total)}</dd>
        </div>
      </dl>

      <div className="mt-3"><ErrorText>{error}</ErrorText></div>

      {/* Actions */}
      {(next || canReject || (order.status === "delivered" && !paid)) && !rejecting && (
        <div className="mt-4 flex flex-wrap gap-2">
          {next && (
            <Button
              onClick={() => act(next.status, () => ownerAPI.updateOrderStatus(order._id, next.status))}
              loading={busy === next.status}
              disabled={!!busy}
            >
              {next.label}
            </Button>
          )}
          {order.status === "delivered" && !paid && (
            <Button
              variant="dark"
              onClick={() => act("cash", () => ownerAPI.markCashCollected(order._id))}
              loading={busy === "cash"}
              disabled={!!busy}
            >
              💵 Mark cash collected
            </Button>
          )}
          {canReject && (
            <Button
              variant="danger"
              onClick={() => setRejecting(true)}
              disabled={!!busy}
              className="ml-auto"
            >
              Reject
            </Button>
          )}
        </div>
      )}

      {rejecting && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
          <label htmlFor={`reject-${order._id}`} className="block text-sm font-semibold text-red-800">
            Reject this order? Reason is optional and shown to the customer.
          </label>
          <input
            id={`reject-${order._id}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Out of stock, kitchen closed…"
            maxLength={200}
            className="mt-2 w-full rounded-xl border-2 border-red-200 bg-paper px-3.5 py-2.5 outline-none focus:border-red-500"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="danger"
              onClick={() =>
                act("rejected", () =>
                  ownerAPI.updateOrderStatus(order._id, "rejected", reason.trim() || undefined)
                )
              }
              loading={busy === "rejected"}
              disabled={!!busy}
            >
              Confirm reject
            </Button>
            <Button variant="outline" onClick={() => setRejecting(false)} disabled={!!busy}>
              Keep order
            </Button>
          </div>
        </div>
      )}
    </article>
  );
}
