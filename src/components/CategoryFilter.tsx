"use client";

import type { ProductCategory } from "@/lib/types";

export type CategoryOption = { value: "All" | ProductCategory; label: string; count: number };

/** Category pills with live counts. Scrolls sideways on phones instead of wrapping onto many rows. */
export default function CategoryFilter({
  options,
  active,
  onChange,
}: {
  options: CategoryOption[];
  active: "All" | ProductCategory;
  onChange: (value: "All" | ProductCategory) => void;
}) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:overflow-visible sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap" role="group" aria-label="Filter products by category">
        {options.map((opt) => {
          const isActive = active === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={isActive}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                isActive ? "brand-gradient-bg text-white shadow-soft" : "bg-white text-neutral-700 ring-1 ring-neutral-200 hover:ring-brand-pink-300"
              }`}
            >
              {opt.label}
              <span className={`rounded-full px-1.5 text-xs ${isActive ? "bg-white/25 text-white" : "bg-neutral-100 text-neutral-500"}`}>{opt.count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
