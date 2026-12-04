import type { MetadataRoute } from "next";
import { CATEGORY_PAGES, isIndexablePage, productsForPage } from "@/lib/categories";
import { getAllProducts } from "@/lib/data/products";
import { SITE_URL } from "@/lib/seo";
import { SITE_INFO } from "@/lib/siteInfo";

export const revalidate = 3600;

const latest = (dates: string[], fallback: string) =>
  dates.length ? new Date(Math.max(...dates.map((d) => new Date(d).getTime()))).toISOString() : fallback;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // If the database can't be reached while building, still publish the static pages instead of failing.
  const products = await getAllProducts().catch(() => []);

  const pageDate = new Date(SITE_INFO.contentUpdated).toISOString();
  const catalogDate = latest(products.map((p) => p.updatedAt), pageDate);

  const routes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: catalogDate, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/shop`, lastModified: catalogDate, changeFrequency: "daily", priority: 0.9 },
    // Category and collection pages (dolls, big teddy, rose / chocolate bouquet, tumblers, combos, occasions).
    // Rule-based collections with no matching products are left out until they have some.
    ...CATEGORY_PAGES.filter((c) => isIndexablePage(c, products)).map((c) => ({
      url: `${SITE_URL}/category/${c.slug}`,
      lastModified: latest(productsForPage(c, products).products.map((p) => p.updatedAt), catalogDate),
      changeFrequency: "daily" as const,
      priority: c.kind === "category" ? 0.8 : 0.7,
    })),
    { url: `${SITE_URL}/trending`, lastModified: catalogDate, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE_URL}/send-gifts-to-nepal`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/help`, lastModified: pageDate, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/contact`, lastModified: pageDate, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/track`, lastModified: pageDate, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/privacy`, lastModified: pageDate, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/terms`, lastModified: pageDate, changeFrequency: "yearly", priority: 0.2 },
  ];

  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${SITE_URL}/product/${product.id}`,
    lastModified: product.updatedAt,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...routes, ...productRoutes];
}
