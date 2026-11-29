import type { Courier } from "./couriers";
import type { ShippingStatus, TrackingStep } from "./types";

/**
 * Server-side helpers shared by the NCM / Upaya tracking integrations.
 * Nothing here is imported by client components, so the API keys never ship
 * to the browser (they are plain `process.env.*`, not `NEXT_PUBLIC_*`).
 */

export const NCM_DUMMY_KEY = "DUMMY_NCM_API_KEY_REPLACE_ME";
export const UPAYA_DUMMY_KEY = "DUMMY_UPAYA_API_KEY_REPLACE_ME";

export type CourierKeyState =
  | { kind: "missing" }
  | { kind: "dummy" }
  | { kind: "real"; key: string };

export function getCourierKey(courier: Courier): CourierKeyState {
  const raw = (courier === "ncm" ? process.env.NCM_API_KEY : process.env.UPAYA_API_KEY)?.trim();
  if (!raw) return { kind: "missing" };
  const dummy = courier === "ncm" ? NCM_DUMMY_KEY : UPAYA_DUMMY_KEY;
  if (raw === dummy || raw.startsWith("DUMMY_")) return { kind: "dummy" };
  return { kind: "real", key: raw };
}

export const COURIER_NAMES: Record<Courier, { short: string; full: string; envVar: string }> = {
  ncm: { short: "NCM", full: "Nepal Can Move", envVar: "NCM_API_KEY" },
  upaya: { short: "Upaya", full: "Upaya Services", envVar: "UPAYA_API_KEY" },
};

export class CourierLookupError extends Error {
  constructor(
    public kind: "not_found" | "rejected" | "unavailable" | "not_configured",
    message: string
  ) {
    super(message);
  }
}

/** A single scan/event as reported by a courier, before it is mapped onto our timeline. */
export interface CourierEvent {
  status: string;
  time: string | null; // ISO string when parseable
  location?: string | null;
}

// ---------------------------------------------------------------------------
// Timeline building (shared with the order-ID flow)
// ---------------------------------------------------------------------------

export const STEP_ORDER: ShippingStatus[] = [
  "processing",
  "dispatched",
  "in_transit",
  "out_for_delivery",
  "delivered",
];

export const STEP_LABELS: Record<ShippingStatus, { label: string; description: string }> = {
  processing: {
    label: "Processing",
    description: "Your order has been received and is being prepared.",
  },
  dispatched: {
    label: "Dispatched",
    description: "Your package has left our Kathmandu facility.",
  },
  in_transit: {
    label: "In Transit",
    description: "On its way to your city.",
  },
  out_for_delivery: {
    label: "Out for Delivery",
    description: "A rider is on the way with your package today.",
  },
  delivered: {
    label: "Delivered",
    description: "Delivered — we hope you loved it!",
  },
  cancelled: {
    label: "Cancelled",
    description: "This order was cancelled.",
  },
};

export function buildSteps(
  status: ShippingStatus,
  courier: Courier | null,
  overrides: Partial<Record<ShippingStatus, { description: string; timestamp: string | null }>> = {}
): TrackingStep[] {
  if (status === "cancelled") {
    const o = overrides.cancelled;
    return [
      {
        key: "cancelled",
        ...STEP_LABELS.cancelled,
        ...(o ? { description: o.description, timestamp: o.timestamp } : {}),
        done: true,
        current: true,
      },
    ];
  }

  const names = COURIER_NAMES[courier === "upaya" ? "upaya" : "ncm"];
  const currentIndex = STEP_ORDER.indexOf(status);

  return STEP_ORDER.map((key, index) => {
    const o = overrides[key];
    return {
      key,
      ...STEP_LABELS[key],
      ...(key === "in_transit"
        ? { label: `In Transit via ${names.short}`, description: `On its way with ${names.full} to your city.` }
        : {}),
      ...(o && index <= currentIndex ? { description: o.description, timestamp: o.timestamp } : {}),
      done: index <= currentIndex,
      current: index === currentIndex,
    };
  });
}

/** Maps a courier's free-text status onto our ShippingStatus vocabulary. */
export function mapCourierStatus(text: string): ShippingStatus {
  const s = text.toLowerCase();
  if (/cancel|return|rto|reject|undeliver/.test(s)) return "cancelled";
  if (/out for delivery|sent for delivery|with rider|on the way/.test(s)) return "out_for_delivery";
  if (/deliver/.test(s)) return "delivered";
  if (/pickup complete|picked up|collected/.test(s)) return "dispatched";
  if (/dispatch|arrived|transit|hub|branch|forwarded/.test(s)) return "in_transit";
  return "processing";
}

/** Turns courier events into the shared timeline shape. */
export function stepsFromEvents(events: CourierEvent[], courier: Courier): TrackingStep[] {
  const sorted = [...events];
  if (sorted.every((e) => e.time && !Number.isNaN(Date.parse(e.time)))) {
    sorted.sort((a, b) => Date.parse(a.time!) - Date.parse(b.time!));
  }

  const overrides: Partial<Record<ShippingStatus, { description: string; timestamp: string | null }>> = {};
  let current: ShippingStatus = "processing";
  for (const e of sorted) {
    const mapped = mapCourierStatus(e.status);
    const description = e.location ? `${e.status} · ${e.location}` : e.status;
    overrides[mapped] = { description, timestamp: e.time };
    if (mapped === "cancelled") {
      current = "cancelled";
    } else if (current !== "cancelled" && STEP_ORDER.indexOf(mapped) >= STEP_ORDER.indexOf(current)) {
      current = mapped;
    }
  }
  return buildSteps(current, courier, overrides);
}

// ---------------------------------------------------------------------------
// HTTP + response normalization
// ---------------------------------------------------------------------------

export async function courierGet(
  courier: Courier,
  url: string,
  headers: Record<string, string>
): Promise<{ status: number; body: unknown }> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", ...headers },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return { status: res.status, body };
  } catch (err) {
    console.error(`[tracking] ${courier} request failed`, err);
    throw new CourierLookupError(
      "unavailable",
      `We couldn't reach ${COURIER_NAMES[courier].full} right now. Please try again in a moment.`
    );
  }
}

/** Throws a clean CourierLookupError for auth / not-found / server failures. */
export function assertCourierResponseOk(courier: Courier, status: number): void {
  const { full, envVar } = COURIER_NAMES[courier];
  if (status === 401 || status === 403) {
    throw new CourierLookupError(
      "rejected",
      `${full} rejected the API key. Please check ${envVar} on the server.`
    );
  }
  if (status === 404) {
    throw new CourierLookupError("not_found", `No ${full} shipment was found for that tracking ID.`);
  }
  if (status < 200 || status >= 300) {
    throw new CourierLookupError(
      "unavailable",
      `${full} tracking is unavailable right now (status ${status}). Please try again later.`
    );
  }
}

function pickString(obj: Record<string, unknown>, keys: string[]): string | null {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return null;
}

function toIso(value: string | null): string | null {
  if (!value) return null;
  const t = Date.parse(value);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

/** Pulls events out of whichever envelope / field names a courier happens to use. */
export function extractEvents(courier: Courier, payload: unknown): CourierEvent[] {
  const notFound = () =>
    new CourierLookupError("not_found", `No ${COURIER_NAMES[courier].full} shipment was found for that tracking ID.`);

  let list: unknown = payload;
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    const obj = payload as Record<string, unknown>;
    const errText = pickString(obj, ["error", "Error", "detail", "message"]);
    const nested = obj.data ?? obj.results ?? obj.history ?? obj.status_history ?? obj.events ?? obj.tracking;
    if (Array.isArray(nested)) {
      list = nested;
    } else if (pickString(obj, ["status", "order_status", "current_status"]) && !errText) {
      list = [obj]; // single status object
    } else if (errText) {
      if (/not found|invalid|no such|does not exist/i.test(errText)) throw notFound();
      throw new CourierLookupError("unavailable", `${COURIER_NAMES[courier].full} replied: ${errText}`);
    } else {
      throw notFound();
    }
  }

  if (!Array.isArray(list) || list.length === 0) throw notFound();

  const events: CourierEvent[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const o = item as Record<string, unknown>;
    const status = pickString(o, ["status", "order_status", "current_status", "event", "description"]);
    if (!status) continue;
    events.push({
      status,
      time: toIso(pickString(o, ["added_time", "created_at", "timestamp", "time", "date", "updated_at"])),
      location: pickString(o, ["location", "branch", "hub", "city"]),
    });
  }
  if (events.length === 0) throw notFound();
  return events;
}

// ---------------------------------------------------------------------------
// Demo data (used while the placeholder API key is still in place)
// ---------------------------------------------------------------------------

function hash(input: string): number {
  let h = 7;
  for (let i = 0; i < input.length; i++) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h;
}

/** Deterministic, realistic-looking scan history for a tracking ID. */
export function mockCourierEvents(courier: Courier, trackingId: string): CourierEvent[] {
  const h = hash(`${courier}:${trackingId}`);
  const destination = ["Pokhara", "Biratnagar", "Butwal", "Chitwan", "Dharan"][h % 5];
  const stage = 2 + (h % 5); // 2..6 events reached

  const template: { status: string; location: string }[] =
    courier === "ncm"
      ? [
          { status: "Pickup Order Created", location: "Kathmandu" },
          { status: "Pickup Complete", location: "Tinkune Branch" },
          { status: "Dispatched", location: `Tinkune → ${destination}` },
          { status: "Arrived", location: `${destination} Branch` },
          { status: "Sent for Delivery", location: destination },
          { status: "Delivered", location: destination },
        ]
      : [
          { status: "Shipment booked", location: "Kathmandu" },
          { status: "Picked up from sender", location: "Kathmandu Hub" },
          { status: "In transit to destination hub", location: `Kathmandu → ${destination}` },
          { status: "Arrived at destination hub", location: `${destination} Hub` },
          { status: "Out for delivery", location: destination },
          { status: "Delivered", location: destination },
        ];

  const reached = template.slice(0, stage);
  const now = Date.now();
  const gapMs = (6 + (h % 5)) * 60 * 60 * 1000;
  return reached.map((e, i) => ({
    ...e,
    time: new Date(now - 90 * 60 * 1000 - (reached.length - 1 - i) * gapMs).toISOString(),
  }));
}
