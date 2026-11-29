import type { Order, ShippingStatus, TrackingStep } from "./types";
import type { Courier } from "./couriers";
import {
  assertCourierResponseOk,
  buildSteps,
  CourierLookupError,
  courierGet,
  extractEvents,
  getCourierKey,
  stepsFromEvents,
  type CourierEvent,
} from "./courier-tracking";
import { fetchUpayaEvents } from "./upaya";

/**
 * Modular NCM (Nepal Can Move) tracking integration — server-side only.
 *
 * `fetchNcmEvents` calls NCM's order status-history endpoint with
 * `process.env.NCM_API_KEY` (sent as `Authorization: Token <key>`, the same
 * scheme `ncm-rates.ts` uses). The key never reaches the browser.
 *
 * Env:
 *   NCM_API_KEY   NCM API token. While it is still the DUMMY_ placeholder the
 *                 public /track page serves demo data instead (see tracking.ts).
 *   NCM_BASE_URL  optional — default https://portal.nepalcanmove.com/api/v1
 *                 (https://demo.nepalcanmove.com/api/v1 for the sandbox)
 */
const NCM_BASE = (process.env.NCM_BASE_URL || "https://portal.nepalcanmove.com/api/v1").replace(/\/$/, "");

/** Fetches and normalizes the scan history for an NCM order/tracking ID. */
export async function fetchNcmEvents(trackingId: string, apiKey: string): Promise<CourierEvent[]> {
  const headers = { Authorization: `Token ${apiKey}` };
  // NCM exposes the full history at /order/statushistory and the latest status
  // at /order/status — prefer the history and fall back to the latest status.
  const paths = ["order/statushistory", "order/status"];

  for (const [i, path] of paths.entries()) {
    const isLast = i === paths.length - 1;
    const url = `${NCM_BASE}/${path}?id=${encodeURIComponent(trackingId)}`;
    const { status, body } = await courierGet("ncm", url, headers);
    if (status === 404 && !isLast) continue;
    assertCourierResponseOk("ncm", status);
    try {
      return extractEvents("ncm", body);
    } catch (err) {
      // Not-found inside a 200 envelope: try the next endpoint before giving up.
      if (!isLast) continue;
      throw err;
    }
  }
  throw new CourierLookupError("not_found", "No Nepal Can Move shipment was found for that tracking ID.");
}

/**
 * Timeline for an existing DollNepal order. Uses the courier's live scans when a
 * real API key is configured and the lookup succeeds; otherwise falls back to the
 * status the admin sets on the order (`shippingStatus`).
 */
export async function getTrackingSteps(order: Order): Promise<{
  steps: TrackingStep[];
  isLive: boolean;
}> {
  const courier: Courier = order.courier === "upaya" ? "upaya" : "ncm";

  if (order.ncmTrackingId && order.shippingStatus !== "cancelled") {
    const keyState = getCourierKey(courier);
    if (keyState.kind === "real") {
      try {
        const events =
          courier === "ncm"
            ? await fetchNcmEvents(order.ncmTrackingId, keyState.key)
            : await fetchUpayaEvents(order.ncmTrackingId, keyState.key);
        return { steps: stepsFromEvents(events, courier), isLive: true };
      } catch (err) {
        console.error("[tracking] live courier lookup failed, using order status", err);
      }
    }
  }

  const status: ShippingStatus = order.shippingStatus;
  return { isLive: false, steps: buildSteps(status, courier) };
}
