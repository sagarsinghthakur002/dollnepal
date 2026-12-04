import { fitDescription, pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { Flame } from "lucide-react";
import ProductGrid from "@/components/ProductGrid";
import { getTrendingProducts } from "@/lib/data/products";

export const revalidate = 60;

export const metadata: Metadata = pageMetadata({
  title: "Trending Dolls, Teddy & Gifts in Nepal",
  description: fitDescription(
    "See what's trending at DollNepal: our most-loved dolls, teddy bears, bouquets, tumblers and gift combos in Nepal.",
    ["Delivery across Nepal via NCM & Upaya.", "Pay by eSewa, Khalti or bank QR, or cash on delivery.", "Order online from Kathmandu.", "Prices in NPR."]
  ),
  path: "/trending",
});

export default async function TrendingPage() {
  const trending = await getTrendingProducts(50);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mb-8">
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-pink-600">
          <Flame size={16} />
          Hot right now
        </span>
        <h1 className="mt-1 font-display text-3xl font-semibold text-neutral-900 sm:text-4xl">Trending Picks</h1>
        <p className="mt-2 max-w-xl text-sm text-neutral-500">
          Our most-loved, most-gifted items — updated by our team as things heat up.
        </p>
      </header>

      <ProductGrid products={trending} emptyMessage="Nothing trending right now — check back soon!" />
    </main>
  );
}
