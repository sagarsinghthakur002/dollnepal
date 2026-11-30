import type { Metadata } from "next";
import Link from "next/link";
import ShopCatalog from "@/components/shop/ShopCatalog";
import { catalogQueryString, parseCatalogParams } from "@/lib/catalog";
import { CATEGORY_PAGES } from "@/lib/categories";
import { getAllProducts } from "@/lib/data/products";
import { breadcrumbJsonLd, jsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop Dolls, Teddy, Bouquets & Gifts Online in Nepal",
  description:
    "Browse DollNepal's dolls, teddy plush, gift bouquets, gift boxes and combo hampers. Search, sort and filter by price (up to Rs. 20,000); delivery across Nepal via NCM & Upaya.",
  // Every filtered / sorted view of the shop is the same page for search engines.
  alternates: { canonical: "/shop" },
  openGraph: { type: "website", title: "Shop dolls, teddy & gifts in Nepal | DollNepal", url: "/shop", locale: "en_NP", images: ["/logo.jpg"] },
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", ...breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Shop", path: "/shop" }]) }) }}
      />
      <header className="mb-6 sm:mb-8">
        <h1 className="font-display text-3xl font-semibold text-neutral-900 sm:text-4xl">
          The <span className="brand-gradient-text">Shop</span>
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-neutral-600">
          Dolls, teddy plush, gift bouquets, gift boxes and combos from Kathmandu, delivered across Nepal with NCM and Upaya. Prices in Nepali rupees.
        </p>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Browse by category">
          {CATEGORY_PAGES.map((c) => (
            <li key={c.slug}>
              <Link href={`/category/${c.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-neutral-700 ring-1 ring-neutral-200 hover:ring-brand-pink-300">
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </header>

      {/* The key restarts the filters when a new search arrives from the navbar while already on /shop. */}
      <ShopCatalog key={catalogQueryString(initial)} products={products} initial={initial} />
    </main>
  );
}
