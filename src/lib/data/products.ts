import { unstable_cache } from "next/cache";
import { adminDb } from "@/lib/firebase/admin";
import { normalizeDiscountPercent } from "@/lib/pricing";
import type { Product, ProductColor } from "@/lib/types";
import type { QueryDocumentSnapshot } from "firebase-admin/firestore";

const COLLECTION = "products";

function parseColors(raw: unknown): ProductColor[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((c): ProductColor | null => {
      if (!c || typeof c.name !== "string" || !c.name.trim()) return null;
      const images = Array.isArray(c.images) ? c.images.filter((u: unknown): u is string => typeof u === "string") : [];
      // Older products have no `inStock` on their colours: treat that as in stock.
      return { name: c.name, hex: typeof c.hex === "string" && c.hex ? c.hex : null, images, inStock: c.inStock !== false };
    })
    .filter((c): c is ProductColor => c !== null);
}

function toProduct(doc: QueryDocumentSnapshot): Product {
  const data = doc.data();
  return {
    id: doc.id,
    name: data.name,
    // Products saved before the "Tumbler" category existed carry the old "Gifts" value: they now show under Tumbler.
    category: data.category === "Gifts" ? "Tumbler" : data.category,
    price: data.price,
    weight: typeof data.weight === "number" ? data.weight : 0,
    imageUrl: data.imageUrl,
    imagePath: data.imagePath ?? null,
    description: data.description ?? "",
    trending: Boolean(data.trending),
    gallery: Array.isArray(data.gallery) ? data.gallery.filter((u: unknown): u is string => typeof u === "string") : [],
    colors: parseColors(data.colors),
    discountPercent: normalizeDiscountPercent(data.discountPercent),
    isOutOfStock: Boolean(data.isOutOfStock),
    isHidden: Boolean(data.isHidden),
    createdAt: data.createdAt?.toDate?.().toISOString() ?? new Date(0).toISOString(),
    updatedAt: (data.updatedAt ?? data.createdAt)?.toDate?.().toISOString() ?? new Date(0).toISOString(),
  };
}

// Hidden filtering happens in memory (not via a Firestore `where`) because
// existing product documents don't have an `isHidden` field yet.
const isVisible = (p: Product) => !p.isHidden;

/** ADMIN ONLY: every product, including hidden ones. */
export async function getAllProductsAdmin(): Promise<Product[]> {
  const snap = await adminDb.collection(COLLECTION).orderBy("createdAt", "desc").get();
  return snap.docs.map(toProduct);
}

/**
 * Public storefront reads. The whole (small) catalogue is fetched once and shared for up to a minute,
 * so page views don't each hit Firestore; admin edits clear it right away (tag "products").
 * Trending / by-id / related are derived from the same cached list.
 */
export const PRODUCTS_CACHE_TAG = "products";

const getCachedVisibleProducts = unstable_cache(
  async (): Promise<Product[]> => (await getAllProductsAdmin()).filter(isVisible),
  ["storefront-products"],
  { revalidate: 60, tags: [PRODUCTS_CACHE_TAG] }
);

/** Public storefront: hidden products are excluded. */
export async function getAllProducts(): Promise<Product[]> {
  try {
    return await getCachedVisibleProducts();
  } catch (err) {
    // While building, an unreachable database shouldn't fail the whole deploy: pages render empty and refresh on first visit.
    // At runtime the error propagates, so a statically cached good page keeps being served instead.
    if (process.env.NEXT_PHASE === "phase-production-build") return [];
    throw err;
  }
}

/** Hidden products return null (-> 404) unless `includeHidden` is set (admin: always a live read). */
export async function getProductById(id: string, includeHidden = false): Promise<Product | null> {
  if (!includeHidden) return (await getAllProducts()).find((p) => p.id === id) ?? null;
  const doc = await adminDb.collection(COLLECTION).doc(id).get();
  return doc.exists ? toProduct(doc as QueryDocumentSnapshot) : null;
}

export async function getTrendingProducts(limit = 4): Promise<Product[]> {
  return (await getAllProducts()).filter((p) => p.trending).slice(0, limit);
}

export async function getProductsByCategory(category: string): Promise<Product[]> {
  return (await getAllProducts()).filter((p) => p.category === category); // already newest first
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  return (await getAllProducts()).filter((p) => p.category === product.category && p.id !== product.id).slice(0, limit);
}
