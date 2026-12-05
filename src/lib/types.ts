import type { Courier } from "./couriers";

export type ProductCategory = "Doll" | "Bouquet" | "Tumbler" | "Combo";

export interface ProductColor {
  name: string;
  hex: string | null; // optional swatch colour like "#ef2f87"
  images: string[]; // photos of this colour (first one is the cover)
  inStock: boolean; // false = hidden from customers (kept in admin); defaults to true
}

export interface Product {
  id: string; // slug
  name: string;
  category: ProductCategory;
  price: number; // NPR
  weight: number; // kg
  imageUrl: string;
  imagePath: string | null; // Vercel Blob URL (same as imageUrl), null for seed/local images
  description: string;
  trending: boolean;
  gallery: string[]; // extra product photos (the main photo is `imageUrl`)
  colors: ProductColor[]; // optional colour options, each with its own photos
  discountPercent: number; // 0-100; `price` stays the base price, final price is derived (see lib/pricing.ts)
  isOutOfStock: boolean; // shown with an "Out of Stock" badge, cannot be added to cart
  isHidden: boolean; // hidden from the public storefront, still visible in admin
  createdAt: string; // ISO
  updatedAt: string; // ISO (falls back to createdAt for products never edited)
}

export interface CartItem {
  productId: string;
  name: string;
  price: number; // unit price AFTER any discount
  originalPrice?: number; // base price, present when a discount was applied
  discountPercent?: number;
  color?: string; // chosen colour option (when the product has colours)
  weight?: number; // kg per unit (absent on carts saved before weights existed)
  image: string;
  qty: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number; // unit price charged (after discount)
  originalPrice?: number; // base price at order time, when discounted
  discountPercent?: number;
  color?: string; // chosen colour option, if any
  weight: number;
  image: string;
  qty: number;
  lineTotal: number;
}

export interface OrderCustomer {
  name: string;
  phone: string;
  location: string;
  /** Optional: the sender's WhatsApp number when the order is a gift for someone else. */
  senderWhatsapp?: string;
}

export type PaymentStatus =
  | "unpaid"
  | "pending_verification"
  | "paid"
  | "refunded";

export type ShippingStatus =
  | "processing"
  | "dispatched"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "esewa" | "khalti" | "bank" | "fonpay" | null;

/** Home = rider brings it to the address; branch = customer collects from the NCM branch. */
export type DeliveryMethod = "home" | "branch";
/** cod = pay the delivery fee now, the rest in cash on delivery; full = pay everything now. */
export type PaymentOption = "cod" | "full";

export interface Order {
  orderId: string;
  customer: OrderCustomer;
  items: OrderItem[];
  subtotal: number;
  deliveryRegion: "inside_valley" | "outside_valley";
  deliveryMethod: DeliveryMethod; // older orders: "home"
  deliveryDestination: string | null; // NCM branch / city chosen at checkout (null for region-based orders)
  totalWeight: number; // kg
  deliveryCharge: number;
  total: number; // subtotal + deliveryCharge
  paymentOption: PaymentOption; // older orders: "full"
  payNow: number; // amount to pay online now (delivery fee for COD, otherwise the full total)
  payOnDelivery: number; // cash to collect on delivery (0 unless COD)
  paymentProofUrl: string | null;
  paymentProofUploadedAt: string | null;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  shippingStatus: ShippingStatus;
  courier: Courier | null; // assigned courier partner
  ncmTrackingId: string | null; // tracking ID for the assigned courier (field name kept for existing data)
  deliveredAt: string | null; // ISO, set when shippingStatus becomes "delivered"
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export interface TrackingStep {
  key: ShippingStatus;
  label: string;
  description: string;
  done: boolean;
  current: boolean;
  timestamp?: string | null; // ISO — when the courier reported this step (courier lookups only)
}

export interface HeroSettings {
  imageUrl: string | null; // desktop / tablet banner (md and up); null = solid fallback colour
  imagePath: string | null; // Vercel Blob URL when uploaded (for cleanup), null for external URLs
  mobileImageUrl: string | null; // optional phone banner (below md); null = the desktop banner is used on phones too
  mobileImagePath: string | null; // Vercel Blob URL when the mobile banner was uploaded, null for external URLs
}

/** Minimal, customer-safe view of an order, used by the "recent orders" list on the track page. */
export interface OrderSummary {
  orderId: string;
  createdAt: string; // ISO
  total: number;
  itemCount: number;
  firstItemName: string;
  firstItemImage: string | null;
  paymentStatus: PaymentStatus;
  shippingStatus: ShippingStatus;
  /** True while the customer may still delete the order themselves (unpaid, not yet handed to a courier). */
  canDelete: boolean;
}
