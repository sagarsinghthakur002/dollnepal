import Link from "next/link";
import Image from "next/image";
import PriceDisplay from "@/components/PriceDisplay";
import AddToCartButton from "@/components/AddToCartButton";
import { formatDiscountBadge, hasDiscount } from "@/lib/pricing";
import { getAvailableColors, isProductSoldOut } from "@/lib/stock";
import type { Product } from "@/lib/types";

export default function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const soldOut = isProductSoldOut(product);
  const available = getAvailableColors(product);
  const swatches = available.slice(0, 4);
  const moreColors = available.length - swatches.length;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-black/5 transition duration-300 hover:-translate-y-0.5 hover:shadow-soft hover:ring-brand-pink-200 focus-within:ring-2 focus-within:ring-brand-pink-300">
      <div className="pointer-events-none absolute left-2 top-2 z-10 flex flex-col items-start gap-1">
        {!soldOut && hasDiscount(product.discountPercent) && (
          <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-bold text-white shadow">{formatDiscountBadge(product.discountPercent)}</span>
        )}
        {product.trending && (
          <span className="inline-flex items-center gap-1 rounded-full bg-neutral-900/85 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur">
            🔥 Trending
          </span>
        )}
      </div>

      <Link href={`/product/${product.id}`} className="relative block aspect-square overflow-hidden bg-brand-cream-200 focus-visible:outline-none" aria-label={product.name}>
        <Image
          src={product.imageUrl}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 1024px) 18vw, (min-width: 768px) 24vw, (min-width: 640px) 32vw, 48vw"
          className={`object-cover transition-transform duration-500 group-hover:scale-105 ${soldOut ? "opacity-60 grayscale-[30%]" : ""}`}
        />
        {soldOut && (
          <span className="absolute inset-x-0 bottom-0 bg-neutral-900/80 py-1.5 text-center text-xs font-semibold text-white">Out of stock</span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1 p-2.5 sm:p-3">
        <p className="text-xs font-medium text-neutral-500">{product.category}</p>
        <Link href={`/product/${product.id}`} className="rounded hover:text-brand-pink-600 focus-visible:outline-2 focus-visible:outline-brand-pink-400">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-tight text-neutral-900 sm:text-sm">{product.name}</h3>
        </Link>

        <PriceDisplay price={product.price} discountPercent={product.discountPercent} />

        {!soldOut && swatches.length > 0 && (
          <div className="flex items-center gap-1" aria-label={`${available.length} colours available`}>
            {swatches.map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="relative h-4 w-4 overflow-hidden rounded-full bg-neutral-200 ring-1 ring-black/10"
                style={c.hex ? { backgroundColor: c.hex } : undefined}
              >
                {!c.hex && c.images[0] && (
                  // eslint-disable-next-line @next/next/no-img-element -- tiny swatch from an arbitrary storage URL
                  <img src={c.images[0]} alt="" className="h-full w-full object-cover" />
                )}
              </span>
            ))}
            {moreColors > 0 && <span className="text-xs font-semibold text-neutral-500">+{moreColors}</span>}
          </div>
        )}

        <div className="mt-1.5">
          <AddToCartButton product={product} />
        </div>
      </div>
    </article>
  );
}
