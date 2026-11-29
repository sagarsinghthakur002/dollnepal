import type { Metadata } from "next";
import ShopCatalog from "@/components/shop/ShopCatalog";
import { catalogQueryString, parseCatalogParams } from "@/lib/catalog";
import { getAllProducts } from "@/lib/data/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Browse DollNepal's full catalogue of dolls, bouquets, gifts and combo hampers. Search, filter by category or price, add to cart, and check out with eSewa, Khalti or bank transfer.",
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; sort?: string; price?: string; stock?: string }>;
}) {
  const params = await searchParams;
  const initial = parseCatalogParams(params);
  // One read of the (small) catalogue; the client filters and sorts it instantly.
  const products = await getAllProducts();

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <header className="mb-6 sm:mb-8">
        <h1 className="font-display text-3xl font-semibold text-neutral-900 sm:text-4xl">
          The <span className="brand-gradient-text">Shop</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm text-neutral-500">Prices in Nepali rupees. Search, sort and filter to find the perfect gift.</p>
      </header>

      {/* The key restarts the filters when a new search arrives from the navbar while already on /shop. */}
      <ShopCatalog key={catalogQueryString(initial)} products={products} initial={initial} />
    </main>
  );
}
