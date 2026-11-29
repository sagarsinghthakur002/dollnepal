import type { DeliveryMethod, PaymentOption } from "./types";

export type DeliveryRegion = "inside_valley" | "outside_valley";

export const DELIVERY_REGIONS: { value: DeliveryRegion; label: string; baseRate: number }[] = [
  { value: "inside_valley", label: "Inside Valley", baseRate: 120 },
  { value: "outside_valley", label: "Outside Valley", baseRate: 200 },
];

export const BASE_WEIGHT_KG = 2;

export function isDeliveryRegion(value: unknown): value is DeliveryRegion {
  return value === "inside_valley" || value === "outside_valley";
}

export function regionLabel(region: DeliveryRegion): string {
  return DELIVERY_REGIONS.find((r) => r.value === region)?.label ?? region;
}

/** Total weight = sum(item weight x quantity), rounded to avoid float drift (0.1 * 3). */
export function totalWeightKg(items: { weight?: number | null; qty: number }[]): number {
  const sum = items.reduce((acc, i) => acc + (Number(i.weight) || 0) * i.qty, 0);
  return Math.round(sum * 1000) / 1000;
}

/**
 * Number of "base rate" units a parcel costs: 1 up to 2 kg, then +1 for every extra started kg.
 * e.g. 4 kg -> 3 units.
 */
export function weightUnits(weightKg: number): number {
  const extraKg = Math.max(0, Math.ceil(Math.round((weightKg - BASE_WEIGHT_KG) * 1000) / 1000));
  return 1 + extraKg;
}

/**
 * Shipping Fee = Base + ceil(Total Weight - 2) x Base   (surcharge only when weight > 2 kg)
 * e.g. 4 kg, Outside Valley = 200 + 2 x 200 = 600.
 */
export function calculateShippingFee(region: DeliveryRegion, weightKg: number): number {
  const base = DELIVERY_REGIONS.find((r) => r.value === region)!.baseRate;
  return base * weightUnits(weightKg);
}

/** Delivery fee when the courier (NCM) quotes a per-destination rate for parcels up to 2 kg. */
export function ncmDeliveryFee(rate: number, weightKg: number): number {
  return rate * weightUnits(weightKg);
}

/** What to pay online now vs. in cash on delivery. */
export function splitPayment(option: PaymentOption, subtotal: number, deliveryCharge: number) {
  if (option === "cod") return { payNow: deliveryCharge, payOnDelivery: subtotal };
  return { payNow: subtotal + deliveryCharge, payOnDelivery: 0 };
}

const VALLEY = ["kathmandu", "lalitpur", "bhaktapur", "patan", "kirtipur", "thimi", "madhyapur"];

/** Maps an NCM destination to the older Inside/Outside Valley label stored on every order. */
export function regionForDestination(name: string, district: string): DeliveryRegion {
  const n = name.toLowerCase();
  const d = district.toLowerCase();
  return VALLEY.some((v) => n.includes(v) || d.includes(v)) ? "inside_valley" : "outside_valley";
}

export const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

/** Human-readable delivery description used on the order page, invoice, admin and messages. */
export function describeDelivery(order: {
  deliveryRegion: DeliveryRegion;
  deliveryMethod?: DeliveryMethod;
  deliveryDestination?: string | null;
}): string {
  if (!order.deliveryDestination) return regionLabel(order.deliveryRegion);
  const how = order.deliveryMethod === "branch" ? "Branch pickup" : "Home delivery";
  return `${titleCase(order.deliveryDestination)} · ${how}`;
}
