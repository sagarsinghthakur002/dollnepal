"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Search, SearchX, SlidersHorizontal, X } from "lucide-react";
import CategoryFilter, { type CategoryOption } from "@/components/CategoryFilter";
import ProductGrid from "@/components/ProductGrid";
import {
  CATEGORIES,
  DEFAULT_FILTERS,
  PRICE_TIERS,
  SORT_OPTIONS,
  applyCatalog,
  catalogQueryString,
  filterExceptCategory,
  hasActiveFilters,
  type CatalogFilters,
  type SortValue,
} from "@/lib/catalog";
import type { Product } from "@/lib/types";

const CATEGORY_LABEL: Record<string, string> = { Doll: "Dolls", Bouquet: "Bouquets", Gifts: "Gifts", Combo: "Combos" };

/**
 * The shop page's interactive part: search box, category pills, price chips, sorting and an in-stock switch.
 * All filtering happens in the browser on the products the server sent (a small catalogue), so results change as you type.
 * The filters are mirrored into the URL (?q=…&price=2000&sort=price-asc) so a filtered view can be shared or bookmarked.
 */
export default function ShopCatalog({ products, initial }: { products: Product[]; initial: CatalogFilters }) {
  const [filters, setFilters] = useState<CatalogFilters>(initial);
  const searchRef = useRef<HTMLInputElement>(null);

  // Typing stays responsive: the (cheap) list recalculation can lag a frame behind the text box.
  const deferredQuery = useDeferredValue(filters.q);
  const effective = useMemo(() => ({ ...filters, q: deferredQuery }), [filters, deferredQuery]);

  const visible = useMemo(() => applyCatalog(products, effective), [products, effective]);

  // Pill counts respect the search / price / stock filters, but not the category itself.
  const categoryOptions: CategoryOption[] = useMemo(() => {
    const pool = filterExceptCategory(products, effective);
    return [
      { value: "All", label: "All", count: pool.length },
      ...CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABEL[c] ?? c, count: pool.filter((p) => p.category === c).length })),
    ];
  }, [products, effective]);

  // Keep the address bar in step with the filters (without adding a history entry per keystroke).
  useEffect(() => {
    const timer = setTimeout(() => {
      const qs = catalogQueryString(filters);
      const next = qs ? `/shop?${qs}` : "/shop";
      if (next !== window.location.pathname + window.location.search) window.history.replaceState(null, "", next);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters]);

  const set = (patch: Partial<CatalogFilters>) => setFilters((f) => ({ ...f, ...patch }));
  const clearAll = () => {
    setFilters(DEFAULT_FILTERS);
    searchRef.current?.focus();
  };

  const searching = filters.q.trim().length > 0;
  const filtered = hasActiveFilters(filters);

  // Filter "pills" that can each be dismissed on their own.
  const pills: { key: string; label: string; remove: () => void }[] = [];
  if (searching) pills.push({ key: "q", label: `“${filters.q.trim()}”`, remove: () => set({ q: "" }) });
  if (filters.category !== "All") pills.push({ key: "category", label: CATEGORY_LABEL[filters.category] ?? filters.category, remove: () => set({ category: "All" }) });
  if (filters.price !== "all") pills.push({ key: "price", label: PRICE_TIERS.find((t) => t.value === filters.price)!.label, remove: () => set({ price: "all" }) });
  if (filters.inStockOnly) pills.push({ key: "stock", label: "In stock only", remove: () => set({ inStockOnly: false }) });

  return (
    <div>
      {/* Search + sort */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor="shop-search" className="sr-only">
            Search products
          </label>
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden />
          <input
            ref={searchRef}
            id="shop-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={filters.q}
            onChange={(e) => set({ q: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Escape" && filters.q) set({ q: "" });
            }}
            placeholder="Search dolls, bouquets, gifts…"
            className="min-h-12 w-full rounded-full border border-neutral-200 bg-white py-3 pl-11 pr-12 text-base shadow-sm focus:border-brand-pink-400 focus:outline-none focus:ring-2 focus:ring-brand-pink-100 [&::-webkit-search-cancel-button]:hidden"
          />
          {filters.q && (
            <button
              type="button"
              onClick={() => {
                set({ q: "" });
                searchRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            >
              <X size={18} aria-hidden />
            </button>
          )}
        </div>

        <div className="relative sm:w-56">
          <label htmlFor="shop-sort" className="sr-only">
            Sort products
          </label>
          <SlidersHorizontal size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden />
          <select
            id="shop-sort"
            value={filters.sort}
            onChange={(e) => set({ sort: e.target.value as SortValue })}
            className="min-h-12 w-full appearance-none rounded-full border border-neutral-200 bg-white py-3 pl-10 pr-4 text-base font-semibold text-neutral-700 shadow-sm focus:border-brand-pink-400 focus:outline-none focus:ring-2 focus:ring-brand-pink-100 sm:text-sm"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Category */}
      <div className="mt-4">
        <CategoryFilter options={categoryOptions} active={filters.category} onChange={(category) => set({ category })} />
      </div>

      {/* Price + stock */}
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max items-center gap-2 sm:w-auto sm:flex-wrap" role="group" aria-label="Filter by price">
            <span className="mr-1 text-sm font-semibold text-neutral-500">Price</span>
            {PRICE_TIERS.map((tier) => {
              const isActive = filters.price === tier.value;
              return (
                <button
                  key={tier.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => set({ price: tier.value })}
                  className={`inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    isActive ? "bg-neutral-900 text-white" : "bg-white text-neutral-700 ring-1 ring-neutral-200 hover:ring-brand-pink-300"
                  }`}
                >
                  {tier.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={filters.inStockOnly}
          onClick={() => set({ inStockOnly: !filters.inStockOnly })}
          className="inline-flex min-h-11 items-center gap-2.5 self-start text-sm font-semibold text-neutral-700"
        >
          <span className={`relative h-6 w-11 rounded-full transition-colors ${filters.inStockOnly ? "bg-emerald-500" : "bg-neutral-300"}`}>
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${filters.inStockOnly ? "translate-x-5" : "translate-x-0.5"}`} />
          </span>
          In stock only
        </button>
      </div>

      {/* Result count + active filters */}
      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-neutral-200/70 pt-4">
        <p className="mr-1 text-sm font-semibold text-neutral-700" aria-live="polite">
          {visible.length} {visible.length === 1 ? "product" : "products"}
        </p>
        {pills.map((pill) => (
          <button
            key={pill.key}
            type="button"
            onClick={pill.remove}
            aria-label={`Remove filter ${pill.label}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-brand-pink-50 px-3 py-1.5 text-xs font-semibold text-brand-pink-700 ring-1 ring-brand-pink-200 hover:bg-brand-pink-100"
          >
            {pill.label}
            <X size={13} aria-hidden />
          </button>
        ))}
        {filtered && (
          <button type="button" onClick={clearAll} className="inline-flex min-h-9 items-center rounded-full px-3 py-1.5 text-xs font-semibold text-brand-purple-600 hover:bg-brand-purple-50">
            Clear all
          </button>
        )}
      </div>

      <div className="mt-5">
        {visible.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-14 text-center shadow-card ring-1 ring-black/5">
            <SearchX size={36} className="mx-auto text-neutral-300" aria-hidden />
            <p className="mt-4 font-display text-lg font-semibold text-neutral-800">
              {searching ? `Nothing matches “${filters.q.trim()}”` : "No products match these filters"}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">
              {searching
                ? "Check the spelling, try a shorter word like “doll” or “rose”, or loosen the price and category filters."
                : "Try a higher price range or another category."}
            </p>
            <button
              type="button"
              onClick={clearAll}
              className="mt-6 inline-flex min-h-11 items-center rounded-full brand-gradient-bg px-6 py-2.5 text-sm font-semibold text-white shadow-soft"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <ProductGrid products={visible} />
        )}
      </div>
    </div>
  );
}
