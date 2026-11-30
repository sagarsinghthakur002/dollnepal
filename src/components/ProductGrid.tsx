import Link from "next/link";
import { PackageSearch } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import type { Product } from "@/lib/types";

export default function ProductGrid({
  products,
  emptyMessage = "No products found.",
}: {
  products: Product[];
  emptyMessage?: string;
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
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
      {products.map((product, i) => (
        <ProductCard key={product.id} product={product} priority={i < 2} />
      ))}
    </div>
  );
}
