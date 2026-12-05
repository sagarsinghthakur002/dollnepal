"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FlaskConical, Loader2, Search } from "lucide-react";
import { COURIER_ID_TRACKING_ENABLED } from "@/lib/constants";
import { formatNPR } from "@/lib/currency";
import { rememberOrder } from "@/lib/recentOrders";
import type { TrackingResponse, TrackMode } from "@/lib/tracking";
import CourierTracking from "./CourierTracking";
import TrackingTimeline from "./TrackingTimeline";

const ALL_TABS: { mode: TrackMode; tab: string; label: string; placeholder: string; hint: string }[] = [
  {
    mode: "order",
    tab: "Order ID",
    label: "Order ID",
    placeholder: "DN-XXXXXXXXX",
    hint: "Find it in your order confirmation.",
  },
  {
    mode: "ncm",
    tab: "NCM Tracking ID",
    label: "NCM Tracking ID",
    placeholder: "e.g. 1234567",
    hint: "The Nepal Can Move tracking number for your parcel.",
  },
  {
    mode: "upaya",
    tab: "Upaya Tracking ID",
    label: "Upaya Tracking ID",
    placeholder: "e.g. UPY-123456",
    hint: "The Upaya Services tracking number for your parcel.",
  },
];

/** Only the Order ID lookup is shown unless courier-ID tracking is switched on in lib/constants.ts. */
const TABS = ALL_TABS.filter((t) => t.mode === "order" || COURIER_ID_TRACKING_ENABLED);

export default function TrackForm({
  initialMode = "order",
  initialValue = "",
  initialResult = null,
}: {
  initialMode?: TrackMode;
  initialValue?: string;
  /** Result pre-fetched on the server for deep links like /track?orderId=DN-123. */
  initialResult?: TrackingResponse | null;
}) {
  const [mode, setMode] = useState<TrackMode>(initialMode);
  const [value, setValue] = useState(initialValue);
  const [result, setResult] = useState<TrackingResponse | null>(initialResult);
  const [loading, setLoading] = useState(false);

  const active = TABS.find((t) => t.mode === mode) ?? TABS[0];

  function switchMode(next: TrackMode) {
    if (next === mode) return;
    setMode(next);
    setValue("");
    setResult(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || loading) return;

    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, trackingId: trimmed }),
      });
      const data = (await res.json()) as TrackingResponse;
      setResult(data);
    } catch {
      setResult({ ok: false, status: 0, error: "Network error — please check your connection and try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {TABS.length > 1 && (
      <div
        role="tablist"
        aria-label="Track by"
        className="mb-4 grid grid-cols-3 gap-1 rounded-full bg-brand-pink-50 p-1 ring-1 ring-brand-pink-100"
      >
        {TABS.map((t) => {
          const selected = t.mode === mode;
          return (
            <button
              key={t.mode}
              type="button"
              role="tab"
              id={`track-tab-${t.mode}`}
              aria-selected={selected}
              aria-controls="track-panel"
              onClick={() => switchMode(t.mode)}
              className={`min-h-11 rounded-full px-2 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                selected
                  ? "brand-gradient-bg text-white shadow-soft"
                  : "text-brand-purple-700 hover:bg-white/70"
              }`}
            >
              {t.tab}
            </button>
          );
        })}
      </div>
      )}

      <form
        onSubmit={handleSubmit}
        id="track-panel"
        {...(TABS.length > 1 ? { role: "tabpanel", "aria-labelledby": `track-tab-${mode}` } : {})}
        className="flex flex-col gap-3 sm:flex-row"
      >
        <div className="w-full">
          <label className="mb-1.5 block px-2 text-xs font-semibold text-neutral-600" htmlFor="track-input">
            {active.label}
          </label>
          <input
            id="track-input"
            type="text"
            required
            maxLength={64}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={active.placeholder}
            autoCapitalize={mode === "order" ? "characters" : "off"}
            autoComplete="off"
            className="w-full rounded-full border border-neutral-200 px-5 py-3 text-base focus:border-brand-pink-400 focus:outline-none sm:text-sm"
          />
          <p className="mt-1.5 px-2 text-xs text-neutral-500">{active.hint}</p>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-full brand-gradient-bg px-6 py-3 text-sm font-semibold text-white shadow-soft transition-transform hover:scale-105 disabled:opacity-70 disabled:hover:scale-100 sm:mt-[1.375rem]"
        >
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          {loading ? "Tracking…" : "Track"}
        </button>
      </form>

      <div className="mt-10" aria-live="polite">
        {result && (result.ok ? <TrackResult result={result} /> : <ErrorMessage message={result.error} />)}
      </div>
    </div>
  );
}

function TrackResult({ result }: { result: Extract<TrackingResponse, { ok: true }> }) {
  const { order } = result;
  const lookedUpOrderId = order?.orderId;

  // An order the customer looked up by ID joins their "recent orders" on this device.
  useEffect(() => {
    if (lookedUpOrderId) rememberOrder(lookedUpOrderId);
  }, [lookedUpOrderId]);

  return (
    <div className="rounded-3xl bg-white p-4 shadow-card ring-1 ring-black/5 sm:p-8">
      {result.demo && (
        <p className="mb-5 flex items-start gap-2 rounded-2xl bg-brand-purple-50 px-4 py-3 text-xs text-brand-purple-800 ring-1 ring-brand-purple-100">
          <FlaskConical size={14} className="mt-0.5 shrink-0" />
          <span>
            <span className="font-semibold">Placeholder API mode.</span> This is demo tracking data. Add a real{" "}
            {result.courier === "upaya" ? "UPAYA_API_KEY" : "NCM_API_KEY"} on the server to see live courier scans.
          </span>
        </p>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        {order ? (
          <>
            <div>
              <p className="font-display text-lg font-semibold text-neutral-900">{order.orderId}</p>
              <p className="text-xs text-neutral-500">
                {order.customerName} · {formatNPR(order.total)}
              </p>
            </div>
            <Link
              href={`/order/${order.orderId}`}
              className="text-xs font-semibold text-brand-purple-600 hover:underline"
            >
              View full order →
            </Link>
          </>
        ) : (
          <div>
            <p className="font-display text-lg font-semibold text-neutral-900">{result.courierName}</p>
            <p className="text-xs text-neutral-500">Shipment status</p>
          </div>
        )}
      </div>

      <CourierTracking
        courier={order ? order.courier : result.courier}
        trackingId={order ? order.courierTrackingId : result.trackingId}
      />
      <TrackingTimeline
        steps={result.steps}
        isLive={result.live}
        demo={result.demo}
        courierName={result.courierName}
      />
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-2xl bg-white px-6 py-10 text-center text-sm text-neutral-500 ring-1 ring-black/5"
    >
      {message}
    </p>
  );
}
