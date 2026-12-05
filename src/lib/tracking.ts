import { getOrderById } from "@/lib/data/orders";
import { COURIER_ID_TRACKING_ENABLED } from "@/lib/constants";
import type { Courier } from "./couriers";
import {
  COURIER_NAMES,
  CourierLookupError,
  getCourierKey,
  mockCourierEvents,
  stepsFromEvents,
} from "./courier-tracking";
import { fetchNcmEvents, getTrackingSteps } from "./ncm";
import { fetchUpayaEvents } from "./upaya";
import type { TrackingStep } from "./types";

export type TrackMode = "order" | "ncm" | "upaya";

export interface TrackedOrderSummary {
  orderId: string;
  customerName: string;
  total: number;
  courier: Courier | null;
  courierTrackingId: string | null;
}

export interface TrackingSuccess {
  ok: true;
  mode: TrackMode;
  trackingId: string;
  courier: Courier | null;
  courierName: string;
  /** True when scans come from a courier API (real key), false for demo data / order status. */
  live: boolean;
  /** True while the placeholder API key is active and the timeline is demo data. */
  demo: boolean;
  order: TrackedOrderSummary | null;
  steps: TrackingStep[];
}

export interface TrackingFailure {
  ok: false;
  error: string;
  status: number;
}

export type TrackingResponse = TrackingSuccess | TrackingFailure;

const ID_PATTERN = /^[A-Za-z0-9._\-\/ ]{1,64}$/;

export function isTrackMode(value: unknown): value is TrackMode {
  return value === "order" || value === "ncm" || value === "upaya";
}

/** Single entry point used by both the /api/track route and the /track page (deep links). */
export async function lookupTracking(mode: unknown, trackingId: unknown): Promise<TrackingResponse> {
  if (!isTrackMode(mode)) {
    return { ok: false, status: 400, error: "Choose Order ID, NCM Tracking ID or Upaya Tracking ID." };
  }
  // Courier-ID lookups are hidden for now (see COURIER_ID_TRACKING_ENABLED), so only Order IDs are accepted.
  if (mode !== "order" && !COURIER_ID_TRACKING_ENABLED) {
    return { ok: false, status: 400, error: "Please enter your DollNepal Order ID." };
  }
  const id = typeof trackingId === "string" ? trackingId.trim() : "";
  if (!id) return { ok: false, status: 400, error: "Please enter a tracking number." };
  if (!ID_PATTERN.test(id)) {
    return { ok: false, status: 400, error: "That doesn't look like a valid tracking number." };
  }

  try {
    return mode === "order" ? await lookupOrder(id) : await lookupCourier(mode, id);
  } catch (err) {
    if (err instanceof CourierLookupError) {
      const status =
        err.kind === "not_found" ? 404 : err.kind === "rejected" || err.kind === "not_configured" ? 502 : 503;
      if (err.kind !== "not_found") console.error("[tracking]", err.kind, err.message);
      return { ok: false, status, error: err.message };
    }
    console.error("[tracking] unexpected error", err);
    return { ok: false, status: 500, error: "Something went wrong while tracking. Please try again." };
  }
}

async function lookupOrder(orderId: string): Promise<TrackingResponse> {
  const order = await getOrderById(orderId);
  if (!order) {
    return { ok: false, status: 404, error: "We couldn't find an order matching that. Double-check your Order ID." };
  }
  const { steps, isLive } = await getTrackingSteps(order);
  return {
    ok: true,
    mode: "order",
    trackingId: order.orderId,
    courier: order.courier,
    courierName: COURIER_NAMES[order.courier === "upaya" ? "upaya" : "ncm"].full,
    live: isLive,
    demo: false,
    order: {
      orderId: order.orderId,
      customerName: order.customer.name,
      total: order.total,
      courier: order.courier,
      courierTrackingId: order.ncmTrackingId,
    },
    steps,
  };
}

async function lookupCourier(courier: Courier, trackingId: string): Promise<TrackingResponse> {
  const keyState = getCourierKey(courier);
  const names = COURIER_NAMES[courier];

  if (keyState.kind === "missing") {
    throw new CourierLookupError(
      "not_configured",
      `${names.full} tracking isn't configured yet. Set ${names.envVar} on the server.`
    );
  }

  const base = { ok: true as const, mode: courier, trackingId, courier, courierName: names.full, order: null };

  if (keyState.kind === "dummy") {
    return {
      ...base,
      live: false,
      demo: true,
      steps: stepsFromEvents(mockCourierEvents(courier, trackingId), courier),
    };
  }

  const events =
    courier === "ncm"
      ? await fetchNcmEvents(trackingId, keyState.key)
      : await fetchUpayaEvents(trackingId, keyState.key);
  return { ...base, live: true, demo: false, steps: stepsFromEvents(events, courier) };
}
