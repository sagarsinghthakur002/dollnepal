"use client";

import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { cartItemKey, useCart } from "@/components/cart/CartContext";
import { formatNPR } from "@/lib/currency";

export default function CartView() {
  const { items, count, subtotal, updateQty, removeItem } = useCart();

  if (items.length === 0) {
    return (
      <div className="rounded-3xl bg-white px-6 py-16 text-center shadow-card ring-1 ring-black/5">
        <ShoppingBag size={36} className="mx-auto text-neutral-300" />
        <p className="mt-4 font-display text-lg font-semibold text-neutral-800">Your cart is empty</p>
        <p className="mt-1 text-sm text-neutral-500">Add a few cute things to get started.</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {[["Dolls", "Doll"], ["Bouquets", "Bouquet"], ["Tumblers", "Tumbler"], ["Combos", "Combo"]].map(([label, value]) => (
            <Link key={value} href={`/shop?category=${value}`} className="inline-flex min-h-11 items-center rounded-full bg-brand-cream-100 px-4 py-2 text-sm font-semibold text-neutral-700 ring-1 ring-black/5 hover:ring-brand-pink-300">
              {label}
            </Link>
          ))}
        </div>
        <Link
          href="/shop"
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full brand-gradient-bg px-7 py-3 text-sm font-semibold text-white shadow-soft transition-transform hover:scale-105"
        >
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 pb-24 lg:grid-cols-3 lg:gap-8 lg:pb-0">
      <div className="space-y-3 lg:col-span-2">
        {items.map((item) => (
          <div key={cartItemKey(item)} className="flex flex-wrap items-center gap-x-3 gap-y-3 rounded-2xl bg-white p-3 shadow-card ring-1 ring-black/5 sm:flex-nowrap sm:gap-4 sm:p-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-brand-cream-200 sm:h-20 sm:w-20">
              <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
            </div>

            <div className="min-w-0 flex-1 basis-[calc(100%-5rem)] sm:basis-auto">
              <Link href={`/product/${item.productId}`} className="font-display text-sm font-semibold text-neutral-900 hover:text-brand-pink-600 line-clamp-2 sm:line-clamp-1">
                {item.name}
              </Link>
              {item.color && <p className="text-xs font-medium text-neutral-500">Colour: {item.color}</p>}
              <p className="text-sm text-neutral-500">
                {formatNPR(item.price)} each
                {item.originalPrice != null && item.originalPrice > item.price && (
                  <>
                    {" "}
                    <span className="text-xs text-neutral-400 line-through">{formatNPR(item.originalPrice)}</span>
                    {item.discountPercent ? (
                      <span className="ml-1 rounded bg-red-50 px-1 py-0.5 text-xs font-bold text-red-600">-{item.discountPercent}%</span>
                    ) : null}
                  </>
                )}
              </p>
            </div>

            <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start sm:gap-4">
              <div className="flex items-center rounded-full border border-neutral-200">
                <button
                  type="button"
                  onClick={() => updateQty(cartItemKey(item), item.qty - 1)}
                  className="flex h-11 w-11 items-center justify-center text-neutral-600 hover:text-brand-pink-600"
                  aria-label={`Decrease quantity of ${item.name}`}
                >
                  <Minus size={14} />
                </button>
                <span className="w-7 text-center text-sm font-semibold text-neutral-800">{item.qty}</span>
                <button
                  type="button"
                  onClick={() => updateQty(cartItemKey(item), item.qty + 1)}
                  className="flex h-11 w-11 items-center justify-center text-neutral-600 hover:text-brand-pink-600"
                  aria-label={`Increase quantity of ${item.name}`}
                >
                  <Plus size={14} />
                </button>
              </div>

              <p className="ml-auto text-right text-sm font-bold text-neutral-900 sm:ml-0 sm:w-24 sm:shrink-0">{formatNPR(item.price * item.qty)}</p>

              <button
                type="button"
                onClick={() => removeItem(cartItemKey(item))}
                aria-label={`Remove ${item.name} from cart`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-neutral-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <aside className="h-fit rounded-3xl bg-white p-4 shadow-card ring-1 ring-black/5 sm:p-6 lg:sticky lg:top-32">
        <h2 className="font-display text-lg font-semibold text-neutral-900">Order summary</h2>
        <div className="mt-4 flex justify-between text-sm text-neutral-600">
          <span>Subtotal ({count} {count === 1 ? "item" : "items"})</span>
          <span className="font-semibold text-neutral-900">{formatNPR(subtotal)}</span>
        </div>
        <p className="mt-1 text-xs text-neutral-400">Delivery charge is calculated at checkout based on weight and region.</p>

        <Link
          href="/checkout"
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full brand-gradient-bg px-6 py-3.5 text-sm font-semibold text-white shadow-soft transition-transform hover:scale-[1.02]"
        >
          Proceed to Checkout
        </Link>
        <p className="mt-3 text-center text-xs text-neutral-500">Pay by eSewa, Khalti or bank QR after you place the order.</p>
        <Link href="/shop" className="mt-1 flex min-h-11 items-center justify-center text-sm font-semibold text-brand-purple-600 hover:underline">
          Continue shopping
        </Link>
      </aside>

      {/* Phones: the total and checkout button stay in reach while scrolling the items. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-neutral-200 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="min-w-0">
          <p className="text-xs text-neutral-500">Subtotal</p>
          <p className="font-display text-lg font-semibold text-neutral-900">{formatNPR(subtotal)}</p>
        </div>
        <Link href="/checkout" className="ml-auto inline-flex min-h-12 items-center justify-center rounded-full brand-gradient-bg px-7 py-3 text-sm font-semibold text-white shadow-soft">
          Checkout
        </Link>
      </div>
    </div>
  );
}
