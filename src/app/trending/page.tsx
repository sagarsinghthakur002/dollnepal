import type { Metadata } from "next";
import { Flame } from "lucide-react";
import ProductGrid from "@/components/ProductGrid";
import { getTrendingProducts } from "@/lib/data/products";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Trending Dolls, Teddy & Gifts in Nepal",
  description: "See what's hot right now at DollNepal: our most-loved dolls, teddy plush, bouquets and gift combos in Nepal, delivered across the country.",
  alternates: { canonical: "/trending" },
  openGraph: { type: "website", title: "Trending gifts in Nepal | DollNepal", url: "/trending", locale: "en_NP", images: ["/logo.jpg"] },
};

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
