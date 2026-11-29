"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ChevronDown, ChevronUp, Search } from "lucide-react";
import { updateOrderStatusAction } from "@/lib/actions/orders";
import { formatNPR } from "@/lib/currency";
import { COURIERS, isCourier, type Courier } from "@/lib/couriers";
import { PAYMENT_STATUSES, SHIPPING_STATUSES } from "@/lib/orderStatus";
import { describeDelivery } from "@/lib/shipping";
import type { Order, PaymentStatus, ShippingStatus } from "@/lib/types";

const PAYMENT_BADGE: Record<PaymentStatus, string> = {
  unpaid: "bg-neutral-100 text-neutral-600",
  pending_verification: "bg-amber-100 text-amber-700",
  paid: "bg-emerald-100 text-emerald-700",
  refunded: "bg-red-100 text-red-700",
};

type Tab = "active" | "delivered";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kathmandu" });
}

export default function OrdersManager({ active, delivered }: { active: Order[]; delivered: Order[] }) {
  const [tab, setTab] = useState<Tab>("active");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const list = tab === "active" ? active : delivered;
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (o) => o.orderId.toLowerCase().includes(q) || o.customer.name.toLowerCase().includes(q) || o.customer.phone.includes(q)
    );
  }, [list, query]);

  function switchTab(next: Tab) {
    setTab(next);
    setExpanded(null);
    setNotice(null);
  }

  /** Called after a save: tells the admin when an order jumped to the other list. */
  function handleSaved(order: Order, shippingStatus: Order["shippingStatus"]) {
    if (shippingStatus === "delivered" && order.shippingStatus !== "delivered") {
      setNotice(`Order ${order.orderId} marked delivered and moved to the Delivered tab.`);
      setExpanded(null);
    } else if (shippingStatus !== "delivered" && order.shippingStatus === "delivered") {
      setNotice(`Order ${order.orderId} moved back to Active orders.`);
      setExpanded(null);
    }
  }

  const tabClass = (t: Tab) =>
    `inline-flex min-h-11 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
      tab === t ? "brand-gradient-bg text-white shadow-soft" : "bg-white text-neutral-600 ring-1 ring-neutral-200 hover:ring-brand-pink-300"
    }`;

  return (
    <div>
      <div className="mb-5">
        <h1 className="font-display text-2xl font-semibold text-neutral-900">Orders</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {active.length} active · {delivered.length} delivered
        </p>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Order lists" className="flex gap-2">
          <button type="button" role="tab" aria-selected={tab === "active"} onClick={() => switchTab("active")} className={tabClass("active")}>
            Active orders
            <span className={`rounded-full px-2 text-xs ${tab === "active" ? "bg-white/25" : "bg-neutral-100"}`}>{active.length}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === "delivered"} onClick={() => switchTab("delivered")} className={tabClass("delivered")}>
            Delivered
            <span className={`rounded-full px-2 text-xs ${tab === "delivered" ? "bg-white/25" : "bg-neutral-100"}`}>{delivered.length}</span>
          </button>
        </div>

        <label className="relative block sm:w-72">
          <span className="sr-only">Search orders</span>
          <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order ID, name or phone"
            className="w-full rounded-full border border-neutral-200 bg-white py-2.5 pl-9 pr-4 text-base focus:border-brand-pink-400 focus:outline-none sm:text-sm"
          />
        </label>
      </div>

      {notice && (
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          <span>
            {notice}{" "}
            {notice.includes("Delivered tab") && (
              <button type="button" onClick={() => switchTab("delivered")} className="font-semibold underline">
                View delivered
              </button>
            )}
          </span>
        </p>
      )}

      <div className="space-y-3">
        {visible.length === 0 && (
          <p className="rounded-2xl bg-white px-6 py-10 text-center text-sm text-neutral-500 ring-1 ring-black/5">
            {query
              ? "No orders match your search."
              : tab === "active"
                ? "No active orders — you're all caught up."
                : "No delivered orders yet."}
          </p>
        )}

        {visible.map((order) => {
          const isOpen = expanded === order.orderId;
          return (
            <div key={order.orderId} className="overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-black/5">
              <button
                type="button"
                onClick={() => setExpanded(isOpen ? null : order.orderId)}
                className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <div>
                  <p className="font-display text-sm font-semibold text-neutral-900">{order.orderId}</p>
                  <p className="text-xs text-neutral-500">
                    {order.customer.name} · {order.customer.phone}
                  </p>
                  {tab === "delivered" && (
                    <p className="mt-0.5 text-xs text-emerald-700">Delivered {formatDate(order.deliveredAt ?? order.updatedAt)}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${PAYMENT_BADGE[order.paymentStatus]}`}>
                    {order.paymentStatus.replace("_", " ")}
                  </span>
                  <span className="rounded-full bg-brand-purple-50 px-2.5 py-1 text-xs font-semibold text-brand-purple-600">
                    {order.shippingStatus.replace(/_/g, " ")}
                  </span>
                  <span className="text-sm font-bold text-neutral-800">{formatNPR(order.total)}</span>
                  {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </button>

              {isOpen && <OrderDetail order={order} onSaved={handleSaved} />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OrderDetail({ order, onSaved }: { order: Order; onSaved: (order: Order, shippingStatus: Order["shippingStatus"]) => void }) {
  const router = useRouter();
  const [paymentStatus, setPaymentStatus] = useState(order.paymentStatus);
  const [shippingStatus, setShippingStatus] = useState(order.shippingStatus);
  const [ncmTrackingId, setNcmTrackingId] = useState(order.ncmTrackingId ?? "");
  const [courier, setCourier] = useState<Courier | "">(order.courier ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const result = await updateOrderStatusAction(order.orderId, {
        paymentStatus,
        shippingStatus,
        courier: isCourier(courier) ? courier : null,
        ncmTrackingId: ncmTrackingId.trim() || null,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setSaved(true);
      onSaved(order, shippingStatus);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border-t border-neutral-100 bg-brand-cream-100/60 px-5 py-5">
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Delivery details</h3>
          <p className="mt-2 text-sm text-neutral-700">{order.customer.name}</p>
          <p className="text-sm text-neutral-700">{order.customer.phone}</p>
          <p className="text-sm text-neutral-700">{order.customer.location}</p>

          {order.paymentProofUrl && (
            <>
              <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-neutral-500">Payment proof</h3>
              <a href={order.paymentProofUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block">
                {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary customer-uploaded blob */}
                <img src={order.paymentProofUrl} alt="Payment screenshot" className="max-h-48 rounded-xl ring-1 ring-black/10" />
              </a>
            </>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={`/order/${order.orderId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center rounded-full bg-white px-4 py-2 text-xs font-semibold text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-50"
            >
              Order page &amp; invoice
            </a>
            <a
              href={`/track?orderId=${order.orderId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center rounded-full bg-white px-4 py-2 text-xs font-semibold text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-50"
            >
              Tracking page
            </a>
          </div>

          <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-neutral-500">Items</h3>
          <ul className="mt-2 space-y-1 text-sm text-neutral-700">
            {order.items.map((item, idx) => (
              <li key={`${item.productId}-${item.color ?? ""}-${idx}`} className="flex justify-between gap-3">
                <span>{item.name}{item.color ? ` (${item.color})` : ""} × {item.qty}</span>
                <span className="font-medium">{formatNPR(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex justify-between border-t border-neutral-200 pt-2 text-sm text-neutral-600">
            <span>Delivery ({describeDelivery(order)}, {order.totalWeight} kg)</span>
            <span className="font-medium">{formatNPR(order.deliveryCharge)}</span>
          </p>
          <p className="mt-1 flex justify-between text-sm font-bold text-neutral-900">
            <span>Total</span>
            <span>{formatNPR(order.total)}</span>
          </p>
          {order.paymentOption === "cod" && (
            <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
              Cash on delivery: customer pays {formatNPR(order.payNow)} online (delivery fee) and {formatNPR(order.payOnDelivery)} in cash to the rider.
            </p>
          )}
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Update status</h3>

          <div className="mt-2 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">Payment status</label>
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm focus:border-brand-pink-400 focus:outline-none"
              >
                {PAYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.replace("_", " ")}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">Shipping status</label>
              <select
                value={shippingStatus}
                onChange={(e) => setShippingStatus(e.target.value as ShippingStatus)}
                className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm focus:border-brand-pink-400 focus:outline-none"
              >
                {SHIPPING_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">Courier partner</label>
              <select
                value={courier}
                onChange={(e) => setCourier(e.target.value as Courier | "")}
                className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm focus:border-brand-pink-400 focus:outline-none"
              >
                <option value="">Not assigned</option>
                {COURIERS.map((c) => (
                  <option key={c.value} value={c.value}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-neutral-600">
                Courier tracking ID <span className="text-neutral-400">(optional)</span>
              </label>
              <input
                type="text"
                value={ncmTrackingId}
                onChange={(e) => setNcmTrackingId(e.target.value)}
                placeholder="e.g. AWB-102938"
                className="w-full rounded-xl border border-neutral-200 px-3 py-2 text-sm focus:border-brand-pink-400 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full brand-gradient-bg px-5 py-2.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] disabled:opacity-60"
            >
              {saving ? "Saving…" : saved ? "Saved ✓" : "Save changes"}
            </button>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
