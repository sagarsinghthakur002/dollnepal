import type { Metadata } from "next";
import { PackageSearch } from "lucide-react";
import RecentOrders from "@/components/track/RecentOrders";
import TrackForm from "@/components/track/TrackForm";
import { isTrackMode, lookupTracking, type TrackMode } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Track Your Order",
  description:
    "Track your DollNepal order by Order ID, Nepal Can Move (NCM) tracking ID or Upaya tracking ID.",
};

type SearchParams = { orderId?: string; mode?: string; id?: string; removed?: string };

export default async function TrackPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { orderId, mode, id, removed } = await searchParams;

  // Deep links: /track?orderId=DN-123 (existing links) or /track?mode=ncm&id=123.
  let initialMode: TrackMode = "order";
  let initialValue = "";
  if (orderId) {
    initialValue = orderId.trim();
  } else if (isTrackMode(mode) && id) {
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
          Track with your DollNepal Order ID, or directly with your NCM or Upaya tracking ID.
        </p>
      </header>

      <TrackForm
        key={`${initialMode}:${initialValue}`}
        initialMode={initialMode}
        initialValue={initialValue}
        initialResult={initialResult}
      />

      <RecentOrders removedNotice={removed === "1"} />
    </main>
  );
}
