import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FaqList from "@/components/FaqList";
import ShopCatalog from "@/components/shop/ShopCatalog";
import { parseCatalogParams } from "@/lib/catalog";
import { CATEGORY_PAGES, categoryBySlug, isIndexablePage, productsForPage } from "@/lib/categories";
import { getAllProducts } from "@/lib/data/products";
import { SITE_URL, absoluteUrl, breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

// Static + refreshed every minute (and instantly after an admin edit), so category pages are fast and crawlable.
export const revalidate = 60;
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return CATEGORY_PAGES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = categoryBySlug(slug);
  if (!page) return {};
  const all = await getAllProducts();
  return pageMetadata({
    title: page.metaTitle,
    description: page.metaDescription,
    path: `/category/${page.slug}`,
    // Rule-based collections with nothing to show are kept out of search results until products match.
    noindex: !isIndexablePage(page, all),
  });
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const page = categoryBySlug(slug);
  if (!page) notFound();

  const { products } = productsForPage(page, await getAllProducts());
  const url = `/category/${page.slug}`;

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Shop", path: "/shop" },
        { name: page.label, path: url },
      ]),
      {
        "@type": "CollectionPage",
        "@id": `${SITE_URL}${url}#page`,
        name: page.h1,
        description: page.metaDescription,
        url: absoluteUrl(url),
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: products.length,
          itemListElement: products.slice(0, 50).map((p, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: p.name,
            url: absoluteUrl(`/product/${p.id}`),
          })),
        },
      },
    ],
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(graph) }} />

      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-neutral-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li><Link href="/" className="hover:text-brand-pink-600">Home</Link></li>
          <li aria-hidden>/</li>
          <li><Link href="/shop" className="hover:text-brand-pink-600">Shop</Link></li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="text-neutral-700">{page.label}</li>
        </ol>
      </nav>

      <header className="mb-6 sm:mb-8">
        <h1 className="font-display text-3xl font-semibold text-neutral-900 sm:text-4xl">{page.h1}</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-neutral-600">{page.intro}</p>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="More categories and collections">
          {CATEGORY_PAGES.filter((c) => c.slug !== page.slug).map((c) => (
            <li key={c.slug}>
              <Link href={`/category/${c.slug}`} className="inline-flex min-h-11 items-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-neutral-700 ring-1 ring-neutral-200 hover:ring-brand-pink-300">
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </header>

      <ShopCatalog products={products} initial={parseCatalogParams({})} basePath={url} lockCategory={page.kind === "category" ? page.category : undefined} />

      <section aria-labelledby="faq-heading" className="mx-auto mt-14 max-w-3xl">
        <h2 id="faq-heading" className="mb-4 font-display text-2xl font-semibold text-neutral-900">
          {page.label} in Nepal: quick answers
        </h2>
        <FaqList items={page.faq} />
      </section>
    </main>
  );
}
