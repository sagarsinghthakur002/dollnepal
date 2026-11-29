"use client";

import { useState } from "react";
import { BUDGET_CHIPS, PRICE_FILTER_MAX, PRICE_SLIDER_STEP } from "@/lib/catalog";

const inputClass =
  "min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-base focus:border-brand-pink-400 focus:outline-none focus:ring-2 focus:ring-brand-pink-100 sm:text-sm";

/**
 * Daraz-style budget filter: Min / Max inputs (Rs. 0 – 20,000) with Apply (or Enter) and Reset,
 * a max-price slider, and "Up to …" quick chips. The parent re-mounts it (via `key`) whenever the applied range
 * changes from elsewhere, so the boxes always show what is actually applied.
 */
export default function PriceRangeFilter({
  min,
  max,
  onApply,
}: {
  min: number | null;
  max: number | null;
  onApply: (min: number | null, max: number | null) => void;
}) {
  const [draftMin, setDraftMin] = useState(min == null ? "" : String(min));
  const [draftMax, setDraftMax] = useState(max == null ? "" : String(max));
  const [error, setError] = useState<string | null>(null);

  function apply() {
    const lo = draftMin.trim() === "" ? null : Number(draftMin);
    const hi = draftMax.trim() === "" ? null : Number(draftMax);
    if ((lo != null && !Number.isFinite(lo)) || (hi != null && !Number.isFinite(hi))) {
      setError("Enter amounts as numbers, like 500.");
      return;
    }
    if ((lo != null && lo < 0) || (hi != null && hi < 0)) {
      setError("Prices can't be negative.");
      return;
    }
    if ((lo != null && lo > PRICE_FILTER_MAX) || (hi != null && hi > PRICE_FILTER_MAX)) {
      setError(`The budget filter goes up to Rs. ${PRICE_FILTER_MAX.toLocaleString("en-US")}.`);
      return;
    }
    if (lo != null && hi != null && lo > hi) {
      setError("Min can't be higher than Max.");
      return;
    }
    setError(null);
    onApply(lo ? Math.round(lo) : null, hi == null ? null : Math.round(hi));
  }

  function reset() {
    setDraftMin("");
    setDraftMax("");
    setError(null);
    onApply(null, null);
  }

  const sliderValue = draftMax.trim() === "" || !Number.isFinite(Number(draftMax)) ? PRICE_FILTER_MAX : Math.min(PRICE_FILTER_MAX, Number(draftMax));
  const chipActive = (v: number) => min == null && max === v;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
      aria-label="Budget filter"
      className="rounded-3xl bg-white p-4 shadow-card ring-1 ring-black/5 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-neutral-900">Budget</h2>
        <p className="text-xs text-neutral-500">Rs. 0 – {PRICE_FILTER_MAX.toLocaleString("en-US")}</p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Quick budgets">
        {BUDGET_CHIPS.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={chipActive(v)}
            onClick={() => onApply(null, v)}
            className={`inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              chipActive(v) ? "bg-neutral-900 text-white" : "bg-neutral-50 text-neutral-700 ring-1 ring-neutral-200 hover:ring-brand-pink-300"
            }`}
          >
            Up to {v.toLocaleString("en-US")}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-end gap-2 sm:gap-3">
        <div className="flex-1">
          <label htmlFor="price-min" className="mb-1 block text-xs font-semibold text-neutral-600">
            Min (Rs.)
          </label>
          <input id="price-min" type="number" inputMode="numeric" min={0} max={PRICE_FILTER_MAX} placeholder="0" value={draftMin} onChange={(e) => setDraftMin(e.target.value)} className={inputClass} />
        </div>
        <span className="pb-3 text-neutral-400" aria-hidden>
          –
        </span>
        <div className="flex-1">
          <label htmlFor="price-max" className="mb-1 block text-xs font-semibold text-neutral-600">
            Max (Rs.)
          </label>
          <input id="price-max" type="number" inputMode="numeric" min={0} max={PRICE_FILTER_MAX} placeholder={String(PRICE_FILTER_MAX)} value={draftMax} onChange={(e) => setDraftMax(e.target.value)} className={inputClass} />
        </div>
      </div>

      <div className="mt-4">
        <label htmlFor="price-slider" className="mb-1 flex justify-between text-xs font-semibold text-neutral-600">
          <span>Max price slider</span>
          <span>Up to Rs. {sliderValue.toLocaleString("en-US")}</span>
        </label>
        <input
          id="price-slider"
          type="range"
          min={0}
          max={PRICE_FILTER_MAX}
          step={PRICE_SLIDER_STEP}
          value={sliderValue}
          onChange={(e) => setDraftMax(e.target.value)}
          className="h-11 w-full cursor-pointer accent-brand-pink-500"
        />
      </div>

      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <button type="submit" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full brand-gradient-bg px-5 py-2 text-sm font-semibold text-white shadow-soft">
          Apply
        </button>
        <button type="button" onClick={reset} className="inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2 text-sm font-semibold text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-50">
          Reset
        </button>
      </div>
    </form>
  );
}
