import { PAYMENT_STATUS_LABEL, SHIPPING_STATUS_LABEL } from "@/lib/orderStatus";
import type { PaymentStatus, ShippingStatus } from "@/lib/types";

const PAYMENT_STYLE: Record<PaymentStatus, { badge: string; dot: string }> = {
  unpaid: { badge: "bg-neutral-100 text-neutral-700", dot: "bg-neutral-400" },
  pending_verification: { badge: "bg-amber-100 text-amber-800", dot: "bg-amber-500" },
  paid: { badge: "bg-emerald-100 text-emerald-800", dot: "bg-emerald-500" },
  refunded: { badge: "bg-red-100 text-red-700", dot: "bg-red-500" },
};

const SHIPPING_STYLE: Record<ShippingStatus, { badge: string; dot: string }> = {
  processing: { badge: "bg-brand-purple-50 text-brand-purple-700", dot: "bg-brand-purple-400" },
  dispatched: { badge: "bg-sky-100 text-sky-800", dot: "bg-sky-500" },
  in_transit: { badge: "bg-sky-100 text-sky-800", dot: "bg-sky-500" },
  out_for_delivery: { badge: "bg-indigo-100 text-indigo-800", dot: "bg-indigo-500" },
  delivered: { badge: "bg-emerald-100 text-emerald-800", dot: "bg-emerald-500" },
  cancelled: { badge: "bg-red-100 text-red-700", dot: "bg-red-500" },
};

const BASE = "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold";

export function PaymentBadge({ status, className = "" }: { status: PaymentStatus; className?: string }) {
  const s = PAYMENT_STYLE[status];
  return (
    <span className={`${BASE} ${s.badge} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden />
      {PAYMENT_STATUS_LABEL[status]}
    </span>
  );
}

export function ShippingBadge({ status, className = "" }: { status: ShippingStatus; className?: string }) {
  const s = SHIPPING_STYLE[status];
  return (
    <span className={`${BASE} ${s.badge} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden />
      {SHIPPING_STATUS_LABEL[status]}
    </span>
  );
}
