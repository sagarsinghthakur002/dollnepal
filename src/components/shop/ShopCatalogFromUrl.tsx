"use client";

import { useSearchParams } from "next/navigation";
import ShopCatalog from "@/components/shop/ShopCatalog";
import { catalogQueryString, parseCatalogParams } from "@/lib/catalog";
import type { Product } from "@/lib/types";

/**
 * Lets /shop be a static, cached page: the server renders the full catalogue (what crawlers see) and
 * this wrapper applies the filters from the address bar (?q=…&category=…) in the browser.
 */
export default function ShopCatalogFromUrl({ products }: { products: Product[] }) {
  const params = useSearchParams();
  const initial = parseCatalogParams(Object.fromEntries(params.entries()));
  // The key restarts the filters when a new search arrives from the navbar while already on /shop.
  return <ShopCatalog key={catalogQueryString(initial)} products={products} initial={initial} />;
}
