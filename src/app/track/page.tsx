import { fitDescription, pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { PackageSearch } from "lucide-react";
import MyOrdersLink from "@/components/track/MyOrdersLink";
import TrackForm from "@/components/track/TrackForm";
import { COURIER_ID_TRACKING_ENABLED } from "@/lib/constants";
import { isTrackMode, lookupTracking, type TrackMode } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata({
  title: "Track Your Order",
  description: fitDescription(
    COURIER_ID_TRACKING_ENABLED
      ? "Track your DollNepal order with your Order ID, or with an NCM or Upaya tracking ID, and see the delivery status of your parcel across Nepal."
      : "Track your DollNepal order with your Order ID and see the latest delivery status of your dolls, bouquets and gifts across Nepal.",
    ["Free to use.", "Order online from Kathmandu.", "Prices in NPR."]
  ),
  path: "/track",
});

type SearchParams = { orderId?: string; mode?: string; id?: string };

export default async function TrackPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { orderId, mode, id } = await searchParams;

  // Deep links: /track?orderId=DN-123 (existing links) or /track?mode=ncm&id=123.
  let initialMode: TrackMode = "order";
  let initialValue = "";
  if (orderId) {
    initialValue = orderId.trim();
  } else if (COURIER_ID_TRACKING_ENABLED && isTrackMode(mode) && id) {
    initialMode = mode;
    initialValue = id.trim();
  }

  const initialResult = initialValue ? await lookupTracking(initialMode, initialValue) : null;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mb-8 text-center">
        <PackageSearch size={28} className="mx-auto text-brand-pink-600" />
        <h1 className="mt-2 font-display text-3xl font-semibold text-neutral-900">Track Your Order</h1>
        <p className="mt-2 text-sm text-neutral-500">
          {COURIER_ID_TRACKING_ENABLED
            ? "Track with your DollNepal Order ID, or directly with your NCM or Upaya tracking ID."
            : "Enter your Order ID to see the latest status of your order."}
        </p>
      </header>

      <TrackForm
        key={`${initialMode}:${initialValue}`}
        initialMode={initialMode}
        initialValue={initialValue}
        initialResult={initialResult}
      />

      <MyOrdersLink />
    </main>
  );
}
