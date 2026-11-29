import {
  assertCourierResponseOk,
  courierGet,
  extractEvents,
  type CourierEvent,
} from "./courier-tracking";

/**
 * Upaya Services tracking integration — server-side only.
 *
 * Env:
 *   UPAYA_API_KEY  Upaya API key (DUMMY_ placeholder => demo data on /track).
 *   UPAYA_API_URL  optional — base URL of Upaya's API.
 *
 * ASSUMPTION: Upaya doesn't publish a public tracking API spec we could verify,
 * so the URL shape (`GET {UPAYA_API_URL}/track/{id}`) and the auth headers below
 * are a best guess. If your Upaya account docs differ, change `url` / `headers`
 * in `fetchUpayaEvents` — everything else (response normalization, error
 * handling, timeline) is shared and tolerant of common field names.
 */
const UPAYA_BASE = (process.env.UPAYA_API_URL || "https://upaya.com.np/api/v1").replace(/\/$/, "");

export async function fetchUpayaEvents(trackingId: string, apiKey: string): Promise<CourierEvent[]> {
  const url = `${UPAYA_BASE}/track/${encodeURIComponent(trackingId)}`;
  const { status, body } = await courierGet("upaya", url, {
    Authorization: `Bearer ${apiKey}`,
    "X-API-Key": apiKey,
  });
  assertCourierResponseOk("upaya", status);
  return extractEvents("upaya", body);
}
