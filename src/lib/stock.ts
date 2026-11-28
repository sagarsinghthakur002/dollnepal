import type { Product, ProductColor } from "@/lib/types";

/** Colours customers can currently see and buy (out-of-stock colours are hidden from the storefront). */
export function getAvailableColors(product: Pick<Product, "colors">): ProductColor[] {
  return product.colors.filter((c) => c.inStock);
}

/**
 * A product is sold out when it is switched to Out of Stock, or when it has colour options
 * and every one of them is out of stock.
 */
export function isProductSoldOut(product: Pick<Product, "isOutOfStock" | "colors">): boolean {
  if (product.isOutOfStock) return true;
  return product.colors.length > 0 && getAvailableColors(product).length === 0;
}
