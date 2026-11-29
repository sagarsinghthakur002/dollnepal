import { descriptionPlain } from "@/lib/description";
import { getFinalPrice } from "@/lib/pricing";
import { isProductSoldOut } from "@/lib/stock";
import type { Product, ProductCategory } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Options shown in the shop toolbar                                   */
/* ------------------------------------------------------------------ */

export const CATEGORIES: ProductCategory[] = ["Doll", "Bouquet", "Gifts", "Combo"];

export const SORT_OPTIONS = [
  { value: "featured", label: "Featured / Default" },
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
] as const;
export type SortValue = (typeof SORT_OPTIONS)[number]["value"];

/** The budget filter works from Rs. 0 up to this amount (inputs and slider are clamped to it). */
export const PRICE_FILTER_MAX = 20000;
export const PRICE_SLIDER_STEP = 500;

/** Quick budget chips: "Up to X" fills Min 0 / Max X. */
export const BUDGET_CHIPS = [1000, 2000, 5000, 10000, 20000] as const;

const clampPrice = (n: number) => Math.min(PRICE_FILTER_MAX, Math.max(0, Math.round(n)));
const asPrice = (v: string | string[] | undefined): number | null => {
  const raw = Array.isArray(v) ? v[0] : v;
  if (raw == null || raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? clampPrice(n) : null;
};

const rs = (n: number) => `Rs. ${n.toLocaleString("en-US")}`;
/** "Up to Rs. 1,000" / "From Rs. 500" / "Rs. 500 – Rs. 2,000". */
export function formatPriceRange(min: number | null, max: number | null): string {
  if (min != null && max != null) return min === 0 ? `Up to ${rs(max)}` : `${rs(min)} – ${rs(max)}`;
  if (max != null) return `Up to ${rs(max)}`;
  if (min != null) return `From ${rs(min)}`;
  return "All prices";
}

export interface CatalogFilters {
  q: string;
  category: "All" | ProductCategory;
  sort: SortValue;
  /** Budget bounds in NPR (inclusive), null = no bound. */
  priceMin: number | null;
  priceMax: number | null;
  inStockOnly: boolean;
}

export const DEFAULT_FILTERS: CatalogFilters = { q: "", category: "All", sort: "featured", priceMin: null, priceMax: null, inStockOnly: false };

type RawParams = Partial<Record<"q" | "category" | "sort" | "price" | "min" | "max" | "stock", string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Turns untrusted URL params into valid filters (anything unknown falls back to the default). */
export function parseCatalogParams(params: RawParams): CatalogFilters {
  const category = first(params.category);
  const sort = first(params.sort);
  // `?price=2000` (old links) still works and means "up to 2,000".
  let priceMin = asPrice(params.min);
  let priceMax = asPrice(params.max) ?? asPrice(params.price);
  if (priceMin != null && priceMax != null && priceMin > priceMax) [priceMin, priceMax] = [priceMax, priceMin];
  if (priceMin === 0) priceMin = null;
  return {
    q: (first(params.q) ?? "").slice(0, 80),
    category: (CATEGORIES as string[]).includes(category ?? "") ? (category as ProductCategory) : "All",
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? (sort as SortValue) : "featured",
    priceMin,
    priceMax,
    inStockOnly: first(params.stock) === "1",
  };
}

/** The inverse of `parseCatalogParams`: only non-default values end up in the URL. */
export function catalogQueryString(f: CatalogFilters): string {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.category !== "All") p.set("category", f.category);
  if (f.priceMin != null) p.set("min", String(f.priceMin));
  if (f.priceMax != null) p.set("max", String(f.priceMax));
  if (f.sort !== "featured") p.set("sort", f.sort);
  if (f.inStockOnly) p.set("stock", "1");
  return p.toString();
}

export function hasActiveFilters(f: CatalogFilters): boolean {
  return Boolean(f.q.trim()) || f.category !== "All" || f.priceMin != null || f.priceMax != null || f.inStockOnly || f.sort !== "featured";
}

/* ------------------------------------------------------------------ */
/* Searching                                                           */
/* ------------------------------------------------------------------ */

const tokensOf = (q: string) =>
  q
    .toLowerCase()
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean);

/** "dolls" should find "Doll": also try the token without a trailing "s". */
const has = (hay: string, token: string) => hay.includes(token) || (token.length > 3 && token.endsWith("s") && hay.includes(token.slice(0, -1)));

/**
 * Relevance of a product to a search query, 0 = no match. Every word must match somewhere
 * (name, category, colour names or description); name matches score highest.
 */
export function searchScore(product: Product, q: string): number {
  const tokens = tokensOf(q);
  if (!tokens.length) return 1;

  const name = product.name.toLowerCase();
  const category = product.category.toLowerCase();
  const colours = product.colors.map((c) => c.name.toLowerCase()).join(" ");
  const description = descriptionPlain(product.description).toLowerCase();

  let score = 0;
  for (const t of tokens) {
    let s = 0;
    if (name.startsWith(t) || name.split(/\s+/).some((w) => w.startsWith(t))) s = 8;
    else if (has(name, t)) s = 5;
    else if (has(category, t)) s = 3;
    else if (has(colours, t)) s = 2;
    else if (has(description, t)) s = 1;
    if (s === 0) return 0; // AND semantics: a word that matches nothing rules the product out
    score += s;
  }
  return score;
}

/** The price a customer actually pays (after any discount); this is what filters and sorting use. */
export const finalPriceOf = (p: Pick<Product, "price" | "discountPercent">) => getFinalPrice(p.price, p.discountPercent);

/* ------------------------------------------------------------------ */
/* Filtering + sorting                                                 */
/* ------------------------------------------------------------------ */

export function matchesPrice(product: Product, min: number | null, max: number | null): boolean {
  const price = finalPriceOf(product);
  return (min == null || price >= min) && (max == null || price <= max);
}

/** Applies every filter except `category` (used for the per-category counts on the pills). */
export function filterExceptCategory(products: Product[], f: CatalogFilters): Product[] {
  return products.filter(
    (p) => (!f.inStockOnly || !isProductSoldOut(p)) && matchesPrice(p, f.priceMin, f.priceMax) && searchScore(p, f.q) > 0
  );
}

export function filterProducts(products: Product[], f: CatalogFilters): Product[] {
  return filterExceptCategory(products, f).filter((p) => f.category === "All" || p.category === f.category);
}

const time = (p: Product) => new Date(p.createdAt).getTime();

export function sortProducts(products: Product[], sort: SortValue, q = ""): Product[] {
  const list = [...products];
  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => finalPriceOf(a) - finalPriceOf(b) || time(b) - time(a));
    case "price-desc":
      return list.sort((a, b) => finalPriceOf(b) - finalPriceOf(a) || time(b) - time(a));
    case "newest":
      return list.sort((a, b) => time(b) - time(a));
    default: {
      // Featured: best search match first when searching, then trending, then newest.
      const scores = new Map(list.map((p) => [p.id, q.trim() ? searchScore(p, q) : 0]));
      return list.sort(
        (a, b) =>
          (scores.get(b.id)! - scores.get(a.id)!) ||
          Number(b.trending) - Number(a.trending) ||
          Number(isProductSoldOut(a)) - Number(isProductSoldOut(b)) ||
          time(b) - time(a)
      );
    }
  }
}

export function applyCatalog(products: Product[], f: CatalogFilters): Product[] {
  return sortProducts(filterProducts(products, f), f.sort, f.q);
}

/** Best matches for the navbar quick-search dropdown. */
export function quickSearch(products: Product[], q: string, limit = 6): { results: Product[]; total: number } {
  const matched = products
    .map((p) => ({ p, s: searchScore(p, q) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || Number(isProductSoldOut(a.p)) - Number(isProductSoldOut(b.p)) || time(b.p) - time(a.p));
  return { results: matched.slice(0, limit).map((x) => x.p), total: matched.length };
}
