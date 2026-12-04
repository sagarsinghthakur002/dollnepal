import { Suspense } from "react";
import Link from "next/link";
import FaqList from "@/components/FaqList";
import ShopCatalog from "@/components/shop/ShopCatalog";
import ShopCatalogFromUrl from "@/components/shop/ShopCatalogFromUrl";
import { parseCatalogParams } from "@/lib/catalog";
import { CATEGORY_PAGES } from "@/lib/categories";
import { getAllProducts } from "@/lib/data/products";
import { AEO_FAQ, pickFaq } from "@/lib/faq";
import { breadcrumbJsonLd, fitDescription, jsonLd, pageMetadata } from "@/lib/seo";

// Static, refreshed every minute and instantly after an admin edit: fast first paint, fully crawlable.
export const revalidate = 60;

// Every filtered / sorted view of the shop is the same page for search engines (canonical /shop).
export const metadata = pageMetadata({
  title: "Shop Dolls, Teddy, Bouquets & Tumblers Nepal",
  description: fitDescription(
    "Shop dolls, big teddy bears, rose and chocolate bouquets, tumblers and surprise combos in Nepal. Prices in NPR.",
    ["Delivery across Nepal via NCM & Upaya.", "Pay by eSewa, Khalti or bank QR, or cash on delivery."]
  ),
  path: "/shop",
});

const SHOP_FAQ = pickFaq(AEO_FAQ, [0, 2, 3, 4]);

export default async function ShopPage() {
  // One read of the (small, cached) catalogue; the client filters and sorts it instantly.
  const products = await getAllProducts();

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", ...breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Shop", path: "/shop" }]) }) }}
      />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-neutral-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link href="/" className="hover:text-brand-pink-600">Home</Link></li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-neutral-700">Shop</li>
        </ol>
      </nav>

      <header className="mb-6 sm:mb-8">
        <h1 className="font-display text-3xl font-semibold text-neutral-900 sm:text-4xl">
          The <span className="brand-gradient-text">Shop</span>: dolls, teddy, bouquets &amp; tumblers in Nepal
        </h1>
        <p className="mt-2 max-w-2xl text-base leading-relaxed text-neutral-600">
          Dolls, big teddy bears, rose and chocolate bouquets, tumblers and surprise gift combos from Kathmandu, delivered across Nepal with NCM and
          Upaya. Prices in Nepali rupees (NPR).
        </p>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Browse by category">
          {CATEGORY_PAGES.filter((c) => c.kind === "category").map((c) => (
            <li key={c.slug}>
              <Link href={`/category/${c.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-neutral-700 ring-1 ring-neutral-200 hover:ring-brand-pink-300">
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </header>

      {/* useSearchParams needs a Suspense boundary: until it resolves, the server-rendered full catalogue is shown. */}
      <Suspense fallback={<ShopCatalog products={products} initial={parseCatalogParams({})} />}>
        <ShopCatalogFromUrl products={products} />
      </Suspense>

      <section aria-labelledby="shop-faq-heading" className="mx-auto mt-14 max-w-3xl">
        <h2 id="shop-faq-heading" className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          Buying gifts in Nepal: quick answers
        </h2>
        <FaqList items={SHOP_FAQ} />
      </section>
    </main>
  );
}
