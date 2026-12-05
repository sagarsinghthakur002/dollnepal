"use server";

import { isCourier, type Courier } from "@/lib/couriers";
import { revalidatePath } from "next/cache";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import { requireAdminSession } from "@/lib/actions/auth";
import { getOrderById } from "@/lib/data/orders";
import { sendAdminNewOrderEmail } from "@/lib/email";
import { head } from "@vercel/blob";
import { deleteBlobQuietly, deleteOrderProofBlobs, isVercelBlobUrl } from "@/lib/blob";
import { canCustomerDeleteOrder, isPaymentStatus, isShippingStatus } from "@/lib/orderStatus";
import { isPayTab } from "@/lib/paymentMethods";
import { PROOF_MAX_BYTES } from "@/lib/proofFile";
import { getFinalPrice, normalizeDiscountPercent } from "@/lib/pricing";
import { generateOrderId } from "@/lib/orderId";
import { getBranches, getDeliveryRates, NcmNotConfiguredError, type NcmBranch } from "@/lib/ncm-rates";
import {
  calculateShippingFee,
  isDeliveryRegion,
  ncmDeliveryFee,
  regionForDestination,
  splitPayment,
  totalWeightKg,
  type DeliveryRegion,
} from "@/lib/shipping";
import type { CartItem, DeliveryMethod, OrderCustomer, OrderSummary, PaymentOption, PaymentStatus, ShippingStatus } from "@/lib/types";

/** Where and how the parcel goes: NCM city + home/branch (live NCM rate), or the fixed Inside/Outside Valley fallback. */
export type DeliverySelection =
  | { mode: "region"; region: DeliveryRegion }
  | { mode: "ncm"; destination: string; method: DeliveryMethod };

export async function createOrderAction(
  cartItems: CartItem[],
  customer: OrderCustomer,
  delivery: DeliverySelection,
  paymentOption: PaymentOption = "full"
): Promise<{ ok: true; orderId: string } | { ok: false; error: string }> {
  try {
    if (!cartItems.length) throw new Error("Your cart is empty.");
    if (!customer.name?.trim() || !customer.phone?.trim()) throw new Error("Name and phone are required.");
    // Optional sender WhatsApp (gift orders): digits, +, spaces and dashes; 7-15 digits.
    const senderWhatsapp = customer.senderWhatsapp?.trim() ?? "";
    if (senderWhatsapp) {
      const digits = senderWhatsapp.replace(/\D/g, "");
      if (!/^\+?[\d\s\-()]{7,24}$/.test(senderWhatsapp) || digits.length < 7 || digits.length > 15) {
        throw new Error("Please enter a valid WhatsApp number (add the country code if it's outside Nepal), or leave it empty.");
      }
    }
    if (paymentOption !== "cod" && paymentOption !== "full") throw new Error("Please choose how you'd like to pay.");

    const isBranchPickup = delivery?.mode === "ncm" && delivery.method === "branch";
    // A street address is needed for home delivery; branch pickup only has an optional note.
    if (!isBranchPickup && !customer.location?.trim()) throw new Error("Please enter your delivery address.");
    if (delivery?.mode === "region" && !isDeliveryRegion(delivery.region)) throw new Error("Please select a delivery region.");
    if (delivery?.mode !== "region" && delivery?.mode !== "ncm") throw new Error("Please choose a delivery location.");

    // Re-derive item prices/names from Firestore rather than trusting the
    // client, so a tampered cart can't under-charge an order.
    const items = await Promise.all(
      cartItems.map(async (item) => {
        const doc = await adminDb.collection("products").doc(item.productId).get();
        if (!doc.exists) throw new Error(`Product "${item.name}" is no longer available.`);
        const data = doc.data()!;
        if (data.isHidden) throw new Error(`Product "${item.name}" is no longer available.`);
        if (data.isOutOfStock) throw new Error(`"${data.name as string}" is currently out of stock. Please remove it from your cart.`);
        // Products with colour options need a valid colour; the photo shown on the order is that colour's photo.
        const colors = Array.isArray(data.colors) ? (data.colors as { name: string; images?: string[]; inStock?: boolean }[]) : [];
        let color: string | undefined;
        let image = data.imageUrl as string;
        if (colors.length > 0) {
          if (colors.every((c) => c.inStock === false)) {
            throw new Error(`"${data.name as string}" is currently out of stock. Please remove it from your cart.`);
          }
          const picked = colors.find((c) => c.name === item.color);
          if (!picked) throw new Error(`Please choose a colour for "${data.name as string}".`);
          if (picked.inStock === false) {
            throw new Error(`"${data.name as string}" in ${picked.name} is out of stock. Please remove it from your cart or choose another colour.`);
          }
          color = picked.name;
          image = picked.images?.[0] ?? image;
        }
        const qty = Math.max(1, Math.floor(item.qty));
        const basePrice = data.price as number;
        const discountPercent = normalizeDiscountPercent(data.discountPercent);
        // The stored `price` is never modified; the charged price is derived from it.
        const unitPrice = getFinalPrice(basePrice, discountPercent);
        return {
          productId: item.productId,
          name: data.name as string,
          price: unitPrice,
          ...(discountPercent > 0 ? { originalPrice: basePrice, discountPercent } : {}),
          weight: typeof data.weight === "number" ? data.weight : 0,
          ...(color ? { color } : {}),
          image,
          qty,
          lineTotal: unitPrice * qty,
        };
      })
    );

    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    // Shipping is always computed server-side from Firestore weights.
    const totalWeight = totalWeightKg(items);

    let deliveryRegion: DeliveryRegion;
    let deliveryMethod: DeliveryMethod = "home";
    let deliveryDestination: string | null = null;
    let deliveryCharge: number;
    let location = customer.location?.trim() ?? "";

    if (delivery.mode === "ncm") {
      // Never trust the client's price: look the destination and its NCM rate up on the server.
      let branch: NcmBranch | undefined;
      let rates: { home: number | null; branch: number | null };
      try {
        branch = (await getBranches()).find((b) => b.name.toLowerCase() === delivery.destination.trim().toLowerCase());
        if (!branch) throw new Error("Please choose a delivery area from the list.");
        rates = await getDeliveryRates(branch.name);
      } catch (err) {
        if (err instanceof NcmNotConfiguredError) throw new Error("Delivery prices are unavailable right now. Please try again shortly.");
        throw err;
      }
      const rate = delivery.method === "branch" ? rates.branch : rates.home;
      if (rate == null) throw new Error("That delivery option isn't available for this area. Please choose another.");
      deliveryMethod = delivery.method === "branch" ? "branch" : "home";
      deliveryDestination = branch.name;
      deliveryRegion = regionForDestination(branch.name, branch.district);
      deliveryCharge = ncmDeliveryFee(rate, totalWeight);
      if (deliveryMethod === "branch") {
        location = `Pickup at NCM ${branch.name} branch${location ? ` — ${location}` : ""}`;
      }
    } else {
      deliveryRegion = delivery.region;
      deliveryCharge = calculateShippingFee(deliveryRegion, totalWeight);
    }

    const { payNow, payOnDelivery } = splitPayment(paymentOption, subtotal, deliveryCharge);
    const orderId = generateOrderId();

    await adminDb
      .collection("orders")
      .doc(orderId)
      .set({
        customer: {
          name: customer.name.trim(),
          phone: customer.phone.trim(),
          location,
          ...(senderWhatsapp ? { senderWhatsapp } : {}),
        },
        items,
        subtotal,
        deliveryRegion,
        deliveryMethod,
        deliveryDestination,
        totalWeight,
        deliveryCharge,
        total: subtotal + deliveryCharge,
        paymentOption,
        payNow,
        payOnDelivery,
        paymentProofUrl: null,
        paymentProofUploadedAt: null,
        paymentStatus: "unpaid" satisfies PaymentStatus,
        paymentMethod: null,
        shippingStatus: "processing" satisfies ShippingStatus,
        courier: null,
        ncmTrackingId: null,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

    revalidatePath("/admin/orders");

    // Instant email to the admin as soon as an order is placed.
    const created = await getOrderById(orderId);
    if (created) await sendAdminNewOrderEmail(created, "placed");

    return { ok: true, orderId };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to place order." };
  }
}

const ORDER_ID_RE = /^[A-Za-z0-9_-]{4,64}$/;

/**
 * Records the customer's payment screenshot and moves the order to "pending_verification"
 * (shown as "Verifying payment" to the customer and flagged for the admin).
 * Calling it again with a new screenshot replaces the old one (e.g. the wrong image was sent).
 */
export async function markPaymentSubmittedAction(
  orderId: string,
  paymentMethod: "esewa" | "khalti" | "bank",
  paymentProofUrl: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!ORDER_ID_RE.test(orderId)) throw new Error("Order not found.");
    if (!isPayTab(paymentMethod)) throw new Error("Please choose how you paid.");

    const ref = adminDb.collection("orders").doc(orderId);
    const existing = await ref.get();
    if (!existing.exists) throw new Error("Order not found.");
    const current = existing.data()!;
    if (current.paymentStatus === "paid") throw new Error("This order is already paid.");
    if (current.paymentStatus === "refunded") throw new Error("This order was refunded, so it can't take a new payment.");
    if (current.shippingStatus === "cancelled") throw new Error("This order was cancelled.");

    // The proof must be a blob uploaded for this order via /api/upload-proof...
    let proofOk = false;
    try {
      proofOk = isVercelBlobUrl(paymentProofUrl) && decodeURIComponent(new URL(paymentProofUrl).pathname).startsWith(`/payment-proofs/${orderId}/`);
    } catch {
      proofOk = false;
    }
    if (!proofOk) throw new Error("Please upload your payment screenshot before submitting.");

    // ...and it must really exist in storage as a small JPG/PNG (the upload token only vouches for the request).
    const meta = await head(paymentProofUrl).catch(() => null);
    if (!meta || !/^image\/(jpeg|png)$/.test(meta.contentType) || meta.size > PROOF_MAX_BYTES) {
      throw new Error("We couldn't find your uploaded screenshot. Please upload it again.");
    }

    const previousProof = (current.paymentProofUrl as string | null | undefined) ?? null;

    await ref.update({
      paymentStatus: "pending_verification" satisfies PaymentStatus,
      paymentMethod,
      paymentProofUrl,
      paymentProofUploadedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // A replaced screenshot is no longer needed.
    if (previousProof && previousProof !== paymentProofUrl) await deleteBlobQuietly(previousProof);

    revalidatePath(`/order/${orderId}`);
    revalidatePath(`/order/${orderId}/thank-you`);
    revalidatePath("/admin/orders");

    // Instant "New Order Received!" email to the admin (once, on the first payment submission).
    if (current.paymentStatus === "unpaid") {
      const updated = await getOrderById(orderId);
      if (updated) await sendAdminNewOrderEmail(updated, "paid");
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to update order." };
  }
}

export async function updateOrderStatusAction(
  orderId: string,
  updates: Partial<{
    paymentStatus: PaymentStatus;
    shippingStatus: ShippingStatus;
    ncmTrackingId: string | null;
    courier: Courier | null;
  }>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireAdminSession();

    const ref = adminDb.collection("orders").doc(orderId);
    const existing = await ref.get();
    if (!existing.exists) throw new Error("Order not found.");

    if (updates.courier != null && !isCourier(updates.courier)) throw new Error("Invalid courier.");

    if (updates.shippingStatus !== undefined && !isShippingStatus(updates.shippingStatus)) throw new Error("Invalid shipping status.");
    if (updates.paymentStatus !== undefined && !isPaymentStatus(updates.paymentStatus)) throw new Error("Invalid payment status.");

    // Delivered orders move to the "Delivered" view: stamp the delivery time (and clear it if reopened).
    const patch: Record<string, unknown> = { ...updates, updatedAt: FieldValue.serverTimestamp() };
    if (updates.shippingStatus !== undefined) {
      const previous = existing.data()?.shippingStatus;
      if (updates.shippingStatus === "delivered" && previous !== "delivered") {
        patch.deliveredAt = FieldValue.serverTimestamp();
      } else if (updates.shippingStatus !== "delivered" && previous === "delivered") {
        patch.deliveredAt = FieldValue.delete();
      }
    }

    await ref.update(patch);

    revalidatePath(`/order/${orderId}`);
    revalidatePath("/admin/orders");
    revalidatePath("/track");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to update order." };
  }
}

function revalidateAfterDelete(orderId: string) {
  revalidatePath("/admin/orders");
  revalidatePath(`/order/${orderId}`);
  revalidatePath(`/order/${orderId}/thank-you`);
  revalidatePath("/track");
}

/**
 * ADMIN: permanently delete an order and its payment screenshots.
 * Irreversible, so the admin UI asks for confirmation first (and the order ID for paid orders).
 */
export async function deleteOrderAction(orderId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireAdminSession();
    if (!ORDER_ID_RE.test(orderId)) throw new Error("Order not found.");

    const ref = adminDb.collection("orders").doc(orderId);
    if (!(await ref.get()).exists) throw new Error("This order has already been deleted.");

    await ref.delete();
    await deleteOrderProofBlobs(orderId);

    revalidateAfterDelete(orderId);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to delete the order." };
  }
}

const phoneDigits = (v: string) => v.replace(/\D/g, "");
/** Compares phone numbers ignoring spaces, dashes and a country code prefix (last 10 digits). */
const samePhone = (a: string, b: string) => {
  const x = phoneDigits(a).slice(-10);
  const y = phoneDigits(b).slice(-10);
  return x.length >= 7 && x === y;
};

/**
 * CUSTOMER: delete their own order. Customers have no accounts, so this needs the order ID plus the phone number
 * used at checkout, and only works while the order is still untouched (unpaid, not with a courier).
 * Anything further along must go through the shop.
 */
export async function deleteMyOrderAction(orderId: string, phone: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    if (!ORDER_ID_RE.test(orderId)) throw new Error("Order not found.");
    const ref = adminDb.collection("orders").doc(orderId);
    const snap = await ref.get();
    if (!snap.exists) throw new Error("This order has already been removed.");
    const data = snap.data()!;

    if (typeof phone !== "string" || !samePhone(phone, String(data.customer?.phone ?? ""))) {
      throw new Error("That phone number doesn't match this order. Use the number you entered at checkout.");
    }
    if (!canCustomerDeleteOrder(data as Parameters<typeof canCustomerDeleteOrder>[0])) {
      throw new Error("This order has a payment or shipment on it, so it can't be deleted here. Message us on WhatsApp and we'll help.");
    }

    await ref.delete();
    await deleteOrderProofBlobs(orderId);

    revalidateAfterDelete(orderId);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to delete the order." };
  }
}

/**
 * CUSTOMER: status cards for the order IDs saved on this device ("recent orders" on the track page).
 * Returns only customer-safe fields; IDs that no longer exist come back in `missing` so the device can forget them.
 */
export async function getOrderSummariesAction(
  orderIds: string[]
): Promise<{ orders: OrderSummary[]; missing: string[] }> {
  const ids = Array.from(new Set((Array.isArray(orderIds) ? orderIds : []).filter((id) => typeof id === "string" && ORDER_ID_RE.test(id)))).slice(0, 10);
  if (!ids.length) return { orders: [], missing: [] };

  try {
    const snaps = await adminDb.getAll(...ids.map((id) => adminDb.collection("orders").doc(id)));
    const orders: OrderSummary[] = [];
    const missing: string[] = [];
    for (const snap of snaps) {
      if (!snap.exists) {
        missing.push(snap.id);
        continue;
      }
      const d = snap.data()!;
      const items = Array.isArray(d.items) ? (d.items as { name?: string; image?: string; qty?: number }[]) : [];
      orders.push({
        orderId: snap.id,
        createdAt: d.createdAt?.toDate?.().toISOString() ?? new Date(0).toISOString(),
        total: Number(d.total) || 0,
        itemCount: items.reduce((sum, i) => sum + (Number(i.qty) || 1), 0),
        firstItemName: items[0]?.name ?? "Order",
        firstItemImage: items[0]?.image ?? null,
        paymentStatus: isPaymentStatus(d.paymentStatus) ? d.paymentStatus : "unpaid",
        shippingStatus: isShippingStatus(d.shippingStatus) ? d.shippingStatus : "processing",
        canDelete: canCustomerDeleteOrder(d as Parameters<typeof canCustomerDeleteOrder>[0]),
      });
    }
    orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return { orders, missing };
  } catch {
    // Can't reach the database: show nothing rather than wrongly telling the device an order is gone.
    return { orders: [], missing: [] };
  }
}
