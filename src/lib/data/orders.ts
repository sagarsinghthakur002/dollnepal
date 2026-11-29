import { adminDb } from "@/lib/firebase/admin";
import { ACTIVE_SHIPPING_STATUSES } from "@/lib/orderStatus";
import type { Order } from "@/lib/types";
import type { QueryDocumentSnapshot } from "firebase-admin/firestore";

const COLLECTION = "orders";

function toOrder(doc: QueryDocumentSnapshot): Order {
  const data = doc.data();
  return {
    orderId: doc.id,
    customer: data.customer,
    items: data.items,
    subtotal: data.subtotal,
    deliveryRegion: data.deliveryRegion ?? "inside_valley",
    deliveryMethod: data.deliveryMethod === "branch" ? "branch" : "home",
    deliveryDestination: data.deliveryDestination ?? null,
    totalWeight: data.totalWeight ?? 0,
    deliveryCharge: data.deliveryCharge ?? 0,
    total: data.total,
    paymentOption: data.paymentOption === "cod" ? "cod" : "full",
    payNow: data.payNow ?? data.total,
    payOnDelivery: data.payOnDelivery ?? 0,
    paymentProofUrl: data.paymentProofUrl ?? null,
    paymentProofUploadedAt: data.paymentProofUploadedAt?.toDate?.().toISOString() ?? null,
    paymentStatus: data.paymentStatus,
    paymentMethod: data.paymentMethod ?? null,
    shippingStatus: data.shippingStatus,
    courier: data.courier === "ncm" || data.courier === "upaya" ? data.courier : null,
    ncmTrackingId: data.ncmTrackingId ?? null,
    deliveredAt: data.deliveredAt?.toDate?.().toISOString() ?? null,
    createdAt: data.createdAt?.toDate?.().toISOString() ?? new Date(0).toISOString(),
    updatedAt: data.updatedAt?.toDate?.().toISOString() ?? new Date(0).toISOString(),
  };
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  const doc = await adminDb.collection(COLLECTION).doc(orderId).get();
  if (!doc.exists) return null;
  return toOrder(doc as QueryDocumentSnapshot);
}

export async function findOrdersByPhone(phone: string): Promise<Order[]> {
  const snap = await adminDb.collection(COLLECTION).where("customer.phone", "==", phone).get();
  return snap.docs
    .map(toOrder)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getAllOrders(): Promise<Order[]> {
  const snap = await adminDb.collection(COLLECTION).orderBy("createdAt", "desc").get();
  return snap.docs.map(toOrder);
}

const time = (iso: string) => new Date(iso).getTime();

/**
 * Orders still in the fulfilment queue (everything except delivered), newest first.
 * Uses an `in` filter + in-memory sort, so no composite Firestore index is needed.
 */
export async function getActiveOrders(): Promise<Order[]> {
  const snap = await adminDb.collection(COLLECTION).where("shippingStatus", "in", ACTIVE_SHIPPING_STATUSES).get();
  return snap.docs.map(toOrder).sort((a, b) => time(b.createdAt) - time(a.createdAt));
}

/**
 * Completed orders, most recently delivered first. Orders delivered before `deliveredAt` existed
 * fall back to their last update time, so no data migration is required.
 */
export async function getDeliveredOrders(): Promise<Order[]> {
  const snap = await adminDb.collection(COLLECTION).where("shippingStatus", "==", "delivered").get();
  return snap.docs
    .map(toOrder)
    .sort((a, b) => time(b.deliveredAt ?? b.updatedAt) - time(a.deliveredAt ?? a.updatedAt));
}
