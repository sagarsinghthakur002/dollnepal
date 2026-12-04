import Link from "next/link";
import { PackageSearch } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/types";

export default function ProductGrid({
  products,
  emptyMessage = "No products found.",
  priorityCount = 0,
}: {
  products: Product[];
  emptyMessage?: string;
  /** How many of the first cards are above the fold and should load eagerly (0 for grids further down a page). */
  priorityCount?: number;
}) {
  if (!products.length) {
    return (
      <div className="rounded-3xl bg-white px-6 py-12 text-center shadow-card ring-1 ring-black/5">
        <PackageSearch size={32} className="mx-auto text-neutral-300" aria-hidden />
        <p className="mt-3 text-sm font-semibold text-neutral-700">{emptyMessage}</p>
        <Link href="/shop" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-brand-purple-600 hover:underline">
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
      {products.map((product, i) => (
        <ProductCard key={product.id} product={product} priority={i < priorityCount} />
      ))}
    </div>
  );
}
