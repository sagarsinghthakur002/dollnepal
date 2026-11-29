import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PRICE_TIERS, matchesPrice } from "@/lib/catalog";
import type { Product } from "@/lib/types";

/** "Gifts for every budget": quick links into the shop's price filter, with how many gifts each holds. */
export default function BudgetShortcuts({ products }: { products: Product[] }) {
  const tiers = PRICE_TIERS.filter((t) => t.max != null);
  return (
    <section aria-labelledby="budget-heading" className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
      <h2 id="budget-heading" className="font-display text-2xl font-semibold text-neutral-900 sm:text-3xl">
        Gifts for every budget
      </h2>
      <ul className="mt-5 grid gap-3 sm:grid-cols-3">
        {tiers.map((t) => {
          const count = products.filter((p) => matchesPrice(p, t.value)).length;
          return (
            <li key={t.value}>
              <Link
                href={`/shop?price=${t.value}&sort=price-asc`}
                className="group flex min-h-16 items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-black/5 transition hover:ring-brand-pink-300"
              >
                <span>
                  <span className="block font-display text-lg font-semibold text-neutral-900">{t.label}</span>
                  <span className="block text-xs text-neutral-500">{count} {count === 1 ? "gift" : "gifts"}</span>
                </span>
                <ArrowUpRight size={20} className="text-neutral-400 transition-colors group-hover:text-brand-pink-600" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
