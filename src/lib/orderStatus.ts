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

/** Customer-facing wording, shared by every status badge so the same state is always called the same thing. */
export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: "Awaiting payment",
  pending_verification: "Verifying payment",
  paid: "Paid",
  refunded: "Refunded",
};

export const SHIPPING_STATUS_LABEL: Record<ShippingStatus, string> = {
  processing: "Processing",
  dispatched: "Dispatched",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/**
 * A customer may delete their own order only while nothing has happened to it yet:
 * no payment recorded, not handed to a courier, not cancelled/delivered.
 * (Anything further along has to go through the shop, so money and parcels are never lost track of.)
 */
export function canCustomerDeleteOrder(order: {
  paymentStatus: PaymentStatus;
  shippingStatus: ShippingStatus;
  courier?: string | null;
  ncmTrackingId?: string | null;
}): boolean {
  return (
    order.paymentStatus === "unpaid" &&
    order.shippingStatus === "processing" &&
    !order.courier &&
    !order.ncmTrackingId
  );
}
