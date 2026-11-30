"use client";

import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useRecentOrderCount } from "@/lib/recentOrders";

/** Compact pointer from the Track page to the full "My Orders" page (only when this device has orders). */
export default function MyOrdersLink() {
  const count = useRecentOrderCount();
  if (count === 0) return null;
  return (
    <Link
      href="/my-orders"
      className="mt-8 flex min-h-14 items-center gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-black/5 transition hover:ring-brand-pink-300"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-pink-50 text-brand-pink-600">
        <ShoppingBag size={18} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-base font-semibold text-neutral-900">My Orders</span>
        <span className="block text-sm text-neutral-500">
          {count} recent {count === 1 ? "order" : "orders"} on this device
        </span>
      </span>
      <ArrowRight size={18} className="text-neutral-400" aria-hidden />
    </Link>
  );
}
