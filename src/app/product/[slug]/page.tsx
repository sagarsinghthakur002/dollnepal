import { descriptionLines, descriptionPlain } from "@/lib/description";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, MessageCircle, QrCode, Truck } from "lucide-react";
import ProductGrid from "@/components/ProductGrid";
import ProductDetailClient from "@/components/ProductDetailClient";
import PriceDisplay from "@/components/PriceDisplay";
import { categoryHref } from "@/lib/categories";
import { SITE_URL, absoluteUrl, breadcrumbJsonLd, fitDescription, jsonLd, pageMetadata, truncate } from "@/lib/seo";
import { SITE_INFO } from "@/lib/siteInfo";
import { hasDiscount, getFinalPrice } from "@/lib/pricing";
import { formatNPR } from "@/lib/currency";
import { getAvailableColors, isProductSoldOut } from "@/lib/stock";
import { getProductById, getRelatedProducts } from "@/lib/data/products";

// Static per product, refreshed every minute and instantly after an admin edit.
export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

// No product is pre-built; each one is generated on first visit, then cached and refreshed (ISR).
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductById(slug);
  if (!product) return { title: "Product not found", robots: { index: false } };

  const price = getFinalPrice(product.price, product.discountPercent);
  const text = descriptionPlain(product.description).replace(/\s+/g, " ").trim();
  // Title: "<name> in Nepal | DollNepal", at most 60 characters in total.
  const tail = " in Nepal | DollNepal";
  const title = `${truncate(product.name, 60 - tail.length)}${tail}`;
  // Description: 150–160 characters: what it is, the NPR price, then delivery / payment facts.
  const lead = `${product.name}${text ? `: ${truncate(text, 70)}` : ` (${product.category})`}`.replace(/\.$/, "");
  const description = fitDescription(`${lead}. Buy online in Nepal for ${formatNPR(price)}.`, [
    "Delivered across Nepal by NCM & Upaya.",
    "Pay by eSewa, Khalti or bank QR, or cash on delivery.",
    "From DollNepal, Kathmandu.",
  ]);

  return pageMetadata({
    title: product.name,
    absoluteTitle: title,
    description,
    path: `/product/${product.id}`,
    image: product.imageUrl,
    imageAlt: `${product.name} – ${product.category.toLowerCase()} in Nepal`,
  });
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductById(slug);
  if (!product) notFound();

  const related = await getRelatedProducts(product, 4);

  const price = getFinalPrice(product.price, product.discountPercent);
  const images = Array.from(new Set([product.imageUrl, ...product.gallery, ...getAvailableColors(product).flatMap((c) => c.images)])).map(absoluteUrl);
  const url = `/product/${product.id}`;

  // Structured data mirrors what the page shows: name, price in NPR, stock status, category breadcrumb.
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${SITE_URL}${url}#product`,
        name: product.name,
        description: descriptionPlain(product.description) || `${product.name} (${product.category}) from DollNepal, Nepal.`,
        image: images,
        sku: product.id,
        category: product.category,
        url: absoluteUrl(url),
        brand: { "@type": "Brand", name: "DollNepal" },
        offers: {
          "@type": "Offer",
          url: absoluteUrl(url),
          priceCurrency: "NPR",
          price,
          itemCondition: "https://schema.org/NewCondition",
          availability: isProductSoldOut(product) ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
          seller: { "@id": `${SITE_URL}/#store` },
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingDestination: { "@type": "DefinedRegion", addressCountry: "NP" },
          },
        },
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: product.category, path: categoryHref(product.category) },
        { name: product.name, path: url },
      ]),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-neutral-500">
          <Link href="/" className="hover:text-brand-pink-600">Home</Link>
          <ChevronRight size={13} />
          <Link href={categoryHref(product.category)} className="hover:text-brand-pink-600">{product.category}</Link>
          <ChevronRight size={13} />
          <span className="text-neutral-700">{product.name}</span>
        </nav>

        <ProductDetailClient
          product={product}
          siteUrl={SITE_URL}
          header={
            <>
              <span className="inline-block rounded-full bg-brand-purple-50 px-3 py-1 text-xs font-semibold text-brand-purple-600">
                {product.category}
              </span>
              {product.trending && (
                <span className="ml-2 inline-block rounded-full bg-neutral-900 px-3 py-1 text-xs font-semibold text-white">
                  🔥 Trending
                </span>
              )}

              <h1 className="mt-3 font-display text-3xl font-semibold text-neutral-900">{product.name}</h1>
              <PriceDisplay price={product.price} discountPercent={product.discountPercent} size="lg" className="mt-3" />
              {hasDiscount(product.discountPercent) && !isProductSoldOut(product) && (
                <p className="mt-1 text-sm font-semibold text-emerald-700">
                  You save {formatNPR(product.price - getFinalPrice(product.price, product.discountPercent))}
                </p>
              )}
              {isProductSoldOut(product) ? (
                <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-sm font-semibold text-red-600">
                  <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden />
                  {product.isOutOfStock ? "Out of stock" : "All colours out of stock"}
                </p>
              ) : (
                <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
                  In stock
                </p>
              )}

              {product.description &&
                (descriptionLines(product.description).length > 1 ? (
                  <ul className="mt-5 max-w-md list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-neutral-600 marker:text-brand-pink-500">
                    {descriptionLines(product.description).map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-5 max-w-md text-sm leading-relaxed text-neutral-600">{descriptionLines(product.description)[0]}</p>
                ))}
            </>
          }
          footer={
            <>
            <ul className="mt-6 grid gap-2 text-sm text-neutral-600 sm:grid-cols-2">
              <li className="flex items-center gap-2 rounded-2xl bg-white p-3 ring-1 ring-black/5">
                <QrCode size={18} className="shrink-0 text-brand-pink-500" aria-hidden /> Pay by eSewa, Khalti or bank QR
              </li>
              <li className="flex items-center gap-2 rounded-2xl bg-white p-3 ring-1 ring-black/5">
                <MessageCircle size={18} className="shrink-0 text-brand-pink-500" aria-hidden /> Questions? We reply on WhatsApp
              </li>
            </ul>
            <div className="mt-3 flex gap-3 rounded-2xl bg-brand-cream-100 p-4 text-sm leading-relaxed text-neutral-600 ring-1 ring-black/5">
              <Truck size={20} className="mt-0.5 shrink-0 text-brand-pink-500" />
              <p>
                Delivered across Nepal with Nepal Can Move or Upaya: usually {SITE_INFO.deliveryTime.insideValley} inside Kathmandu Valley and{" "}
                {SITE_INFO.deliveryTime.outsideValley} elsewhere. The delivery fee shows before you pay.{" "}
                <Link href="/help#delivery" className="font-semibold text-brand-purple-600 hover:underline">
                  Delivery &amp; returns
                </Link>
              </p>
            </div>
            </>
          }
        />

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="mt-16">
            <h2 id="related-heading" className="mb-6 font-display text-2xl font-semibold text-neutral-900">
              You might also like
            </h2>
            <ProductGrid products={related} />
          </section>
        )}
      </main>
    </>
  );
}
