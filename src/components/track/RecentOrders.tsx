"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, PackageOpen, ShoppingBag, Trash2 } from "lucide-react";
import DeleteOrderDialog from "@/components/order/DeleteOrderDialog";
import { PaymentBadge, ShippingBadge } from "@/components/order/StatusBadge";
import { getOrderSummariesAction } from "@/lib/actions/orders";
import { formatNPR } from "@/lib/currency";
import { forgetOrders, readRecentOrders } from "@/lib/recentOrders";
import type { OrderSummary } from "@/lib/types";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kathmandu" });

/**
 * "Your recent orders": the orders this device has placed or opened, with live status badges.
 * Each can be removed (unpaid orders are deleted for real after confirmation; others are only cleared from this list).
 */
export default function RecentOrders({ removedNotice = false, showEmpty = false }: { removedNotice?: boolean; showEmpty?: boolean }) {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null); // null = loading
  const [target, setTarget] = useState<OrderSummary | null>(null);
  const [notice, setNotice] = useState<string | null>(removedNotice ? "Your order was deleted." : null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const ids = readRecentOrders();
      if (!ids.length) {
        if (!cancelled) setOrders([]);
        return;
      }
      const { orders: found, missing } = await getOrderSummariesAction(ids);
      if (cancelled) return;
      if (missing.length) forgetOrders(missing); // deleted since: don't keep a dead link around
      setOrders(found);
    }
    load().catch(() => !cancelled && setOrders([]));
    return () => {
      cancelled = true;
    };
  }, []);

  if (orders !== null && orders.length === 0 && !notice && !showEmpty) return null;

  return (
    <section aria-labelledby="recent-orders-heading" className={showEmpty ? "" : "mt-12"}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="recent-orders-heading" className="font-display text-xl font-semibold text-neutral-900">
          Your recent orders
        </h2>
        <p className="text-xs text-neutral-500">Saved on this device only</p>
      </div>

      <div aria-live="polite">
        {notice && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden /> {notice}
          </p>
        )}
      </div>

      {orders !== null && orders.length === 0 && showEmpty ? (
        <div className="mt-4 rounded-3xl bg-white px-6 py-12 text-center shadow-card ring-1 ring-black/5">
          <ShoppingBag size={34} className="mx-auto text-neutral-300" aria-hidden />
          <p className="mt-4 font-display text-lg font-semibold text-neutral-800">No orders on this device yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">
            Orders you place here show up automatically. Placed one on another phone? Look it up with your Order ID.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
            <Link href="/shop" className="inline-flex min-h-11 items-center justify-center rounded-full brand-gradient-bg px-6 py-2.5 text-sm font-semibold text-white shadow-soft">
              Start shopping
            </Link>
            <Link href="/track" className="inline-flex min-h-11 items-center justify-center rounded-full px-6 py-2.5 text-sm font-semibold text-brand-purple-600 ring-1 ring-brand-purple-200 hover:bg-brand-purple-50">
              Track with an Order ID
            </Link>
          </div>
        </div>
      ) : orders === null ? (
        <ul className="mt-4 space-y-3" aria-label="Loading your orders">
          {[0, 1].map((i) => (
            <li key={i} className="h-24 animate-pulse rounded-2xl bg-white ring-1 ring-black/5" />
          ))}
        </ul>
      ) : (
        <ul className="mt-4 space-y-3">
          {orders.map((o) => (
            <li key={o.orderId} className="rounded-2xl bg-white p-3 shadow-card ring-1 ring-black/5 sm:p-4">
              <div className="flex gap-3 sm:gap-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-brand-cream-200 sm:h-20 sm:w-20">
                  {o.firstItemImage ? (
                    <Image src={o.firstItemImage} alt="" fill sizes="80px" className="object-cover" />
                  ) : (
                    <PackageOpen className="m-auto h-full text-neutral-300" size={24} aria-hidden />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-semibold text-neutral-900">
                    {o.firstItemName}
                    {o.itemCount > 1 && <span className="font-normal text-neutral-500"> + {o.itemCount - 1} more</span>}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    {o.orderId} · {formatDate(o.createdAt)} · <span className="font-semibold text-neutral-700">{formatNPR(o.total)}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <PaymentBadge status={o.paymentStatus} />
                    <ShippingBadge status={o.shippingStatus} />
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-3">
                {o.paymentStatus === "unpaid" && o.shippingStatus !== "cancelled" ? (
                  <Link
                    href={`/order/${o.orderId}`}
                    className="inline-flex min-h-11 items-center rounded-full brand-gradient-bg px-5 py-2 text-sm font-semibold text-white shadow-soft"
                  >
                    Complete payment
                  </Link>
                ) : (
                  <Link
                    href={`/order/${o.orderId}`}
                    className="inline-flex min-h-11 items-center rounded-full bg-neutral-900 px-5 py-2 text-sm font-semibold text-white"
                  >
                    View order
                  </Link>
                )}
                <Link
                  href={`/track?orderId=${o.orderId}`}
                  className="inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-semibold text-brand-purple-600 hover:bg-brand-purple-50"
                >
                  Track
                </Link>
                <button
                  type="button"
                  onClick={() => setTarget(o)}
                  className="ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-neutral-500 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={15} aria-hidden /> {o.canDelete ? "Delete" : "Remove"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {target && (
        <DeleteOrderDialog
          orderId={target.orderId}
          deletableOnServer={target.canDelete}
          open
          onClose={() => setTarget(null)}
          onDone={(result) => {
            setOrders((prev) => (prev ?? []).filter((x) => x.orderId !== target.orderId));
            setNotice(result === "deleted" ? `Order ${target.orderId} was deleted.` : `Order ${target.orderId} was removed from this device.`);
            setTarget(null);
          }}
        />
      )}
    </section>
  );
}
