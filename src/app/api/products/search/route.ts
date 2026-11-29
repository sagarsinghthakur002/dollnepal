import { NextResponse } from "next/server";
import { quickSearch, finalPriceOf } from "@/lib/catalog";
import { getAllProducts } from "@/lib/data/products";
import { isProductSoldOut } from "@/lib/stock";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

// Typing in the navbar search fires a request per pause, so the product list is kept in memory for a minute
// instead of re-reading Firestore every time (keeps us well inside the free-tier read quota).
const TTL_MS = 60_000;
let cache: { at: number; products: Product[] } | null = null;

async function visibleProducts(): Promise<Product[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.products;
  const products = await getAllProducts();
  cache = { at: Date.now(), products };
  return products;
}

/** GET /api/products/search?q=bunny&limit=6 -> best matches for the navbar quick-search. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const limit = Math.min(8, Math.max(1, Number(url.searchParams.get("limit")) || 6));

  if (q.length < 2) return NextResponse.json({ results: [], total: 0 });

  try {
    const { results, total } = quickSearch(await visibleProducts(), q, limit);
    return NextResponse.json(
      {
        total,
        results: results.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          imageUrl: p.imageUrl,
          price: p.price,
          finalPrice: finalPriceOf(p),
          discountPercent: p.discountPercent,
          soldOut: isProductSoldOut(p),
        })),
      },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } }
    );
  } catch {
    return NextResponse.json({ results: [], total: 0, error: "Search is unavailable right now." }, { status: 503 });
  }
}
