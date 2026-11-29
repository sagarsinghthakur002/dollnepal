"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { formatNPR } from "@/lib/currency";

interface QuickResult {
  id: string;
  name: string;
  category: string;
  imageUrl: string;
  price: number;
  finalPrice: number;
  discountPercent: number;
  soldOut: boolean;
}

const BROWSE = [
  { label: "Dolls", href: "/shop?category=Doll" },
  { label: "Bouquets", href: "/shop?category=Bouquet" },
  { label: "Gifts", href: "/shop?category=Gifts" },
  { label: "Combos", href: "/shop?category=Combo" },
  { label: "Under Rs. 1,000", href: "/shop?price=1000" },
];

/**
 * Search bar shown under the navbar: as you type it suggests matching products (debounced),
 * Enter / "See all results" opens the full, filterable results in the shop.
 * Keyboard: ↑ ↓ to move through suggestions, Enter to open, Esc to close.
 */
export default function ProductSearch({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<QuickResult[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const term = q.trim();

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        if (term.length < 2) {
          setResults([]);
          setTotal(0);
          setStatus("idle");
          return;
        }
        setStatus("loading");
        try {
          const res = await fetch(`/api/products/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
          if (!res.ok) throw new Error("search failed");
          const data = (await res.json()) as { results: QuickResult[]; total: number };
          setResults(data.results);
          setTotal(data.total);
          setActive(-1);
          setStatus("done");
        } catch (err) {
          if ((err as Error).name !== "AbortError") setStatus("error");
        }
      },
      term.length < 2 ? 0 : 250
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  function goToShop() {
    if (!term) return;
    router.push(`/shop?q=${encodeURIComponent(term)}`);
    onClose();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown" && results.length) {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp" && results.length) {
      e.preventDefault();
      setActive((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const picked = results[active];
      if (picked) {
        router.push(`/product/${picked.id}`);
        onClose();
      } else {
        goToShop();
      }
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl" role="search">
      <div className="relative">
        <label htmlFor="nav-search" className="sr-only">
          Search products
        </label>
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden />
        <input
          ref={inputRef}
          id="nav-search"
          type="search"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="nav-search-results"
          aria-activedescendant={active >= 0 ? `nav-search-opt-${active}` : undefined}
          aria-autocomplete="list"
          autoFocus
          autoComplete="off"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search dolls, bouquets, gifts…"
          className="min-h-12 w-full rounded-full border border-neutral-200 bg-white py-3 pl-11 pr-24 text-base shadow-sm focus:border-brand-pink-400 focus:outline-none focus:ring-2 focus:ring-brand-pink-100 [&::-webkit-search-cancel-button]:hidden"
        />
        <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center">
          {status === "loading" && <Loader2 size={16} className="mr-1 animate-spin text-neutral-400" aria-label="Searching" />}
          {q && (
            <button
              type="button"
              onClick={() => {
                setQ("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="flex h-10 w-10 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            >
              <X size={18} aria-hidden />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-10 items-center rounded-full px-3 text-sm font-semibold text-neutral-500 hover:bg-neutral-100"
          >
            Close
          </button>
        </div>
      </div>

      <div className="mt-2 max-h-[60vh] overflow-y-auto" aria-live="polite">
        {term.length < 2 && (
          <div className="flex flex-wrap items-center gap-2 py-1">
            <span className="text-xs font-semibold text-neutral-500">Browse</span>
            {BROWSE.map((b) => (
              <Link
                key={b.href}
                href={b.href}
                onClick={onClose}
                className="inline-flex min-h-11 items-center rounded-full bg-brand-cream-100 px-4 py-2 text-sm font-semibold text-neutral-700 ring-1 ring-black/5 hover:ring-brand-pink-300"
              >
                {b.label}
              </Link>
            ))}
          </div>
        )}

        {term.length >= 2 && status === "done" && results.length === 0 && (
          <div className="px-2 py-4 text-center">
            <p className="text-sm font-semibold text-neutral-800">No products match “{term}”</p>
            <p className="mt-1 text-xs text-neutral-500">Try a shorter or different word.</p>
            <Link href="/shop" onClick={onClose} className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-brand-purple-600 hover:underline">
              Browse the whole shop
            </Link>
          </div>
        )}

        {status === "error" && <p className="px-2 py-4 text-center text-sm text-red-600">Search isn&apos;t working right now. Press Enter to search in the shop instead.</p>}

        {results.length > 0 && (
          <>
            <ul id="nav-search-results" role="listbox" aria-label="Matching products" className="divide-y divide-neutral-100">
              {results.map((r, i) => (
                <li key={r.id} id={`nav-search-opt-${i}`} role="option" aria-selected={i === active}>
                  <Link
                    href={`/product/${r.id}`}
                    onClick={onClose}
                    className={`flex min-h-16 items-center gap-3 rounded-2xl px-2 py-2 ${i === active ? "bg-brand-pink-50" : "hover:bg-brand-cream-100"}`}
                  >
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-brand-cream-200">
                      <Image src={r.imageUrl} alt="" fill sizes="48px" className={`object-cover ${r.soldOut ? "opacity-60" : ""}`} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-neutral-900">{r.name}</span>
                      <span className="block text-xs text-neutral-500">{r.category}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      {r.soldOut ? (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-600">Out of stock</span>
                      ) : (
                        <>
                          <span className="block text-sm font-bold text-brand-purple-700">{formatNPR(r.finalPrice)}</span>
                          {r.discountPercent > 0 && <span className="block text-xs text-neutral-400 line-through">{formatNPR(r.price)}</span>}
                        </>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={goToShop}
              className="mt-1 flex min-h-12 w-full items-center justify-center rounded-2xl bg-neutral-900 px-4 py-3 text-sm font-semibold text-white"
            >
              See {total > results.length ? `all ${total} results` : `results`} for “{term}”
            </button>
          </>
        )}
      </div>
    </div>
  );
}
