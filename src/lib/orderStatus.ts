import type { PaymentStatus, ShippingStatus } from "@/lib/types";

export const PAYMENT_STATUSES: PaymentStatus[] = ["unpaid", "pending_verification", "paid", "refunded"];

/** Orders still being fulfilled (cancelled orders stay here until you decide otherwise). */
export const ACTIVE_SHIPPING_STATUSES: ShippingStatus[] = [
  "processing",
  "dispatched",
  "in_transit",
  "out_for_delivery",
  "cancelled",
];

export const SHIPPING_STATUSES: ShippingStatus[] = [...ACTIVE_SHIPPING_STATUSES.filter((s) => s !== "cancelled"), "delivered", "cancelled"];

export function isShippingStatus(value: unknown): value is ShippingStatus {
  return typeof value === "string" && (SHIPPING_STATUSES as string[]).includes(value);
}

export function isPaymentStatus(value: unknown): value is PaymentStatus {
  return typeof value === "string" && (PAYMENT_STATUSES as string[]).includes(value);
}
