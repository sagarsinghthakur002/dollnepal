import type { FaqItem } from "@/components/FaqList";
import { descriptionPlain } from "@/lib/description";
import { fitDescription } from "@/lib/seo";
import { SITE_INFO } from "@/lib/siteInfo";
import type { Product, ProductCategory } from "@/lib/types";

export interface CategoryPage {
  slug: string;
  /** "category" pages list one product category; "collection" pages (big teddy, rose bouquet, occasions…) pick products by rule. */
  kind: "category" | "collection";
  category?: ProductCategory;
  select?: (product: Product) => boolean;
  /** Occasion pages show the whole range when nothing matches the rule, so they never look empty. */
  fallbackToAll?: boolean;
  /** Short label for links and breadcrumbs. */
  label: string;
  /** <title> without the brand suffix (the layout template adds " | DollNepal"); keep under ~48 characters. */
  metaTitle: string;
  /** 150–160 characters (built with fitDescription). */
  metaDescription: string;
  h1: string;
  /** Answer-first opening paragraph, visible on the page. */
  intro: string;
  faq: FaqItem[];
}

const delivery = `Usually ${SITE_INFO.deliveryTime.insideValley} inside Kathmandu Valley and ${SITE_INFO.deliveryTime.outsideValley} elsewhere in Nepal once your payment is confirmed. We deliver with Nepal Can Move (NCM) and Upaya.`;
const pay = "You can pay with eSewa, Khalti or a bank transfer by scanning the QR code at checkout and uploading your payment screenshot. Cash on delivery is also available: you pay the delivery fee online and the product price in cash.";
const surprise = "Yes. At checkout enter the receiver's name, phone number and address and we deliver it to them. If you pay in full online, the receiver pays nothing at the door.";
const abroad = "Yes. Choose the gift, enter the receiver's details at checkout and pay online from anywhere. Message us on WhatsApp for payment options from your country, and we deliver it in Nepal.";

const FILLERS = [
  "Delivery across Nepal via NCM & Upaya.",
  "Pay by eSewa, Khalti or bank QR, or cash on delivery.",
  "Order online from Kathmandu.",
  "Prices in NPR.",
];
const desc = (base: string) => fitDescription(base, FILLERS);

const text = (p: Product) => `${p.name} ${descriptionPlain(p.description)}`.toLowerCase();
const inCategories = (...cats: ProductCategory[]) => (p: Product) => cats.includes(p.category);
const BIG = /(giant|big|large|jumbo|huge|\b[3-9]\s?(ft|feet|foot)\b|\b(6\d|7\d|8\d|9\d|1\d\d)\s?cm\b)/;

export const CATEGORY_PAGES: CategoryPage[] = [
  /* ------------------------- product categories ------------------------- */
  {
    slug: "dolls",
    kind: "category",
    category: "Doll",
    label: "Dolls",
    metaTitle: "Cute Dolls & Plush Toys in Nepal",
    metaDescription: desc("Buy cute dolls, plush toys and teddy bears in Nepal. Pick your doll online from DollNepal, a gift shop in Kathmandu."),
    h1: "Cute dolls & plush toys in Nepal",
    intro:
      "DollNepal sells cute dolls and soft plush toys, including teddies, from Kathmandu. Order online, pay by eSewa, Khalti or bank QR, and we deliver across Nepal with Nepal Can Move or Upaya.",
    faq: [
      { q: "Where can I buy a doll or teddy in Nepal?", a: "You can order dolls and plush toys online from DollNepal, a gift shop in Kathmandu. Pick one from this page, add it to your cart and check out. Each product page shows its price, colours and stock; message us on WhatsApp if you're after a specific size." },
      { q: "Can I send a doll as a surprise gift in Nepal?", a: surprise },
      { q: "How long does delivery take?", a: delivery },
    ],
  },
  {
    slug: "bouquets",
    kind: "category",
    category: "Bouquet",
    label: "Bouquets",
    metaTitle: "Rose & Chocolate Bouquets in Nepal",
    metaDescription: desc("Order rose bouquets, chocolate bouquets and gift bouquets online in Nepal for birthdays, anniversaries and surprises."),
    h1: "Rose & chocolate bouquets in Nepal",
    intro:
      "DollNepal's bouquets, from rose bouquets to chocolate bouquets, make an easy surprise for birthdays, anniversaries and special days. Order online from Kathmandu and we deliver across Nepal with Nepal Can Move or Upaya.",
    faq: [
      { q: "How do I order a bouquet to be delivered in Nepal?", a: "Choose a bouquet on this page, add it to your cart and enter the receiver's name, phone number and delivery address at checkout. You'll see the delivery price for their area before you pay." },
      { q: "Can I send a bouquet as a surprise?", a: surprise },
      { q: "How can I pay?", a: pay },
    ],
  },
  {
    slug: "tumblers",
    kind: "category",
    category: "Tumbler",
    label: "Tumblers",
    metaTitle: "Aesthetic Tumblers in Nepal",
    metaDescription: desc("Buy aesthetic and insulated tumblers in Nepal, ideal as bottle gifts for her or him. Order online from DollNepal in Kathmandu."),
    h1: "Aesthetic tumblers in Nepal",
    intro:
      "Looking for a tumbler in Nepal? DollNepal sells aesthetic and insulated tumblers that double as bottle gifts, packed in Kathmandu and delivered across Nepal with Nepal Can Move or Upaya.",
    faq: [
      { q: "Where can I buy an aesthetic tumbler in Nepal?", a: "DollNepal is an online gift shop in Kathmandu with a tumbler range. Choose a tumbler on this page, check the colours and price on its product page, add it to your cart and check out. We deliver across Nepal." },
      { q: "Can I send a tumbler as a gift to someone else?", a: surprise },
      { q: "How long does delivery take?", a: delivery },
    ],
  },
  {
    slug: "combos",
    kind: "category",
    category: "Combo",
    label: "Combos",
    metaTitle: "Surprise Gift Combos & Hampers in Nepal",
    metaDescription: desc("Gift combos, hampers and custom surprise gift boxes in Nepal, such as doll and bouquet bundles, from DollNepal in Kathmandu."),
    h1: "Surprise gift combos & hampers in Nepal",
    intro:
      "DollNepal's combo sets and surprise gift boxes bundle gifts together, like a doll with a bouquet, so one order covers the whole surprise. Order online from Kathmandu and we deliver across Nepal with Nepal Can Move or Upaya.",
    faq: [
      { q: "What is in a gift combo?", a: "Combos bundle items such as a doll and a bouquet into one gift. Each combo's page lists what's included, its price and its stock." },
      { q: "Can I send a combo as a surprise?", a: surprise },
      { q: "How can I pay?", a: pay },
    ],
  },

  /* ----------------------- collections (by rule / occasion) ----------------------- */
  {
    slug: "big-teddy",
    kind: "collection",
    select: (p) => p.category === "Doll" && /teddy|bear/.test(text(p)) && BIG.test(text(p)),
    label: "Big teddy",
    metaTitle: "Big & Giant Teddy Bears in Nepal",
    metaDescription: desc("Buy a big or giant teddy bear in Nepal. Soft, cuddly teddies for birthdays, anniversaries and Valentine surprises from DollNepal."),
    h1: "Big & giant teddy bears in Nepal",
    intro:
      "Want a big teddy in Nepal? DollNepal sells soft, cuddly teddy bears, including giant sizes, for birthdays, anniversaries and Valentine surprises. Order online and we deliver across Nepal.",
    faq: [
      { q: "Where can I buy a big teddy bear in Nepal?", a: "DollNepal, an online gift shop in Kathmandu, sells big and giant teddy bears. Choose a size on this page, check the price and colours on its product page, and check out. We deliver across Nepal with NCM or Upaya." },
      { q: "What is the price of a teddy bear in Nepal?", a: "Teddy prices depend on size and style, and every price on this page is shown in Nepali rupees (NPR). Larger teddies cost more and may add to the delivery fee, which checkout shows before you pay." },
      { q: "Can I send a big teddy as a surprise?", a: surprise },
    ],
  },
  {
    slug: "rose-bouquet",
    kind: "collection",
    select: (p) => (p.category === "Bouquet" || p.category === "Combo") && /\brose/.test(text(p)),
    label: "Rose bouquet",
    metaTitle: "Rose Bouquets in Nepal – Order Online",
    metaDescription: desc("Order a rose bouquet online in Nepal for birthdays, anniversaries and Valentine's Day. Hand-picked at DollNepal in Kathmandu."),
    h1: "Rose bouquets in Nepal",
    intro:
      "Looking for a rose bouquet in Nepal? DollNepal's rose bouquets are a classic surprise for her or him. Order online from Kathmandu and we deliver across Nepal with Nepal Can Move or Upaya.",
    faq: [
      { q: "How can I order a rose bouquet in Nepal?", a: "Choose a rose bouquet on this page, add it to your cart and enter the receiver's name, phone number and address at checkout. You'll see the delivery price for their area before you pay." },
      { q: "Can I send a rose bouquet to Nepal from abroad?", a: abroad },
      { q: "How long does delivery take?", a: delivery },
    ],
  },
  {
    slug: "chocolate-bouquet",
    kind: "collection",
    select: (p) => (p.category === "Bouquet" || p.category === "Combo") && /chocolate|choco/.test(text(p)),
    label: "Chocolate bouquet",
    metaTitle: "Chocolate Bouquets in Nepal – Order Online",
    metaDescription: desc("Order a chocolate bouquet online in Nepal, a sweet surprise for birthdays, anniversaries and Valentine's Day, from DollNepal."),
    h1: "Chocolate bouquets in Nepal",
    intro:
      "A chocolate bouquet is a sweet surprise for any occasion. DollNepal packs chocolate bouquets in Kathmandu and delivers them across Nepal with Nepal Can Move or Upaya.",
    faq: [
      { q: "Where can I buy a chocolate bouquet in Nepal?", a: "Order online from DollNepal, a gift shop in Kathmandu. Choose a chocolate bouquet on this page, add it to your cart and check out with the receiver's details. We deliver across Nepal." },
      { q: "Can I send a chocolate bouquet to Nepal from abroad?", a: abroad },
      { q: "How can I pay?", a: pay },
    ],
  },
  {
    slug: "valentine-gifts",
    kind: "collection",
    select: inCategories("Bouquet", "Doll", "Combo"),
    fallbackToAll: true,
    label: "Valentine gifts",
    metaTitle: "Valentine Gifts in Nepal – For Her & Him",
    metaDescription: desc("Valentine gift ideas in Nepal: rose bouquets, chocolate bouquets, cute dolls and big teddies for her or him, from DollNepal."),
    h1: "Valentine gifts in Nepal",
    intro:
      "Looking for a Valentine gift in Nepal? Rose bouquets, chocolate bouquets, big teddies and cute dolls are our most romantic picks. Order online and we deliver the surprise across Nepal.",
    faq: [
      { q: "What are good Valentine gifts in Nepal?", a: "Rose bouquets, chocolate bouquets, big teddy bears and cute dolls are popular Valentine gifts at DollNepal, and combos bundle several together. Browse this page to see current prices in NPR." },
      { q: "Can I send a Valentine surprise to someone in Nepal?", a: surprise },
      { q: "Can I order a Valentine gift from abroad?", a: abroad },
    ],
  },
  {
    slug: "birthday-surprise",
    kind: "collection",
    select: inCategories("Combo", "Doll", "Bouquet", "Tumbler"),
    fallbackToAll: true,
    label: "Birthday surprise",
    metaTitle: "Birthday Surprise Gifts in Nepal",
    metaDescription: desc("Birthday surprise gift ideas in Nepal: combos, dolls, bouquets and tumblers delivered to your loved one by DollNepal."),
    h1: "Birthday surprise gifts in Nepal",
    intro:
      "Planning a birthday surprise in Nepal? Gift combos, cute dolls, bouquets and tumblers from DollNepal make an easy birthday gift. Order online and we deliver across Nepal.",
    faq: [
      { q: "What is a good birthday surprise gift in Nepal?", a: "Gift combos are the easiest birthday surprise because they bundle items such as a doll and a bouquet. Dolls, bouquets and tumblers also work well on their own. Browse this page for current prices in NPR." },
      { q: "Can I send a birthday surprise to someone else in Nepal?", a: surprise },
      { q: "How long does delivery take?", a: delivery },
    ],
  },
  {
    slug: "anniversary-gifts",
    kind: "collection",
    select: inCategories("Bouquet", "Combo", "Doll"),
    fallbackToAll: true,
    label: "Anniversary gifts",
    metaTitle: "Anniversary Gifts in Nepal – Order Online",
    metaDescription: desc("Anniversary gift ideas in Nepal: rose bouquets, chocolate bouquets, big teddies and gift combos, delivered by DollNepal."),
    h1: "Anniversary gifts in Nepal",
    intro:
      "Looking for an anniversary gift in Nepal? Rose bouquets, chocolate bouquets, teddies and gift combos from DollNepal make the day feel special. Order online and we deliver across Nepal.",
    faq: [
      { q: "What are good anniversary gifts in Nepal?", a: "Rose bouquets, chocolate bouquets, big teddy bears and gift combos are popular anniversary gifts at DollNepal. Browse this page for the current range and prices in NPR." },
      { q: "Can I send an anniversary gift to someone in Nepal?", a: surprise },
      { q: "How can I pay?", a: pay },
    ],
  },
  {
    slug: "gifts-for-her",
    kind: "collection",
    select: inCategories("Bouquet", "Doll", "Combo", "Tumbler"),
    fallbackToAll: true,
    label: "Gifts for her",
    metaTitle: "Gifts for Her in Nepal – Surprise Ideas",
    metaDescription: desc("Gift ideas for her in Nepal: rose bouquets, chocolate bouquets, cute dolls, big teddies and tumblers, from DollNepal."),
    h1: "Gifts for her in Nepal",
    intro:
      "Finding a gift for her in Nepal is easy with DollNepal: rose bouquets, chocolate bouquets, cute dolls, big teddies and aesthetic tumblers. Order online and we deliver the surprise across Nepal.",
    faq: [
      { q: "What is a good gift for her in Nepal?", a: "Rose and chocolate bouquets, cute dolls, big teddy bears and aesthetic tumblers are popular gifts for her at DollNepal. Combos bundle several into one surprise. Browse this page for prices in NPR." },
      { q: "Can I plan a surprise for her from abroad?", a: abroad },
      { q: "How long does delivery take?", a: delivery },
    ],
  },
  {
    slug: "gifts-for-him",
    kind: "collection",
    select: inCategories("Tumbler", "Combo"),
    fallbackToAll: true,
    label: "Gifts for him",
    metaTitle: "Gifts for Him in Nepal – Surprise Ideas",
    metaDescription: desc("Gift ideas for him in Nepal: insulated tumblers, gift combos and surprise boxes, delivered across Nepal by DollNepal."),
    h1: "Gifts for him in Nepal",
    intro:
      "Looking for a gift for him in Nepal? Insulated tumblers and surprise gift combos from DollNepal are simple, useful presents. Order online and we deliver across Nepal.",
    faq: [
      { q: "What is a good gift for him in Nepal?", a: "Insulated tumblers and surprise gift combos are practical gifts for him at DollNepal. Browse this page for the current range and prices in NPR, and check each product page for colours." },
      { q: "Can I plan a surprise for him from abroad?", a: abroad },
      { q: "How can I pay?", a: pay },
    ],
  },
];

export const categoryBySlug = (slug: string) => CATEGORY_PAGES.find((c) => c.slug === slug);

/** Slug of the page that lists a whole product category (collections are not product categories). */
export const categorySlugFor = (category: ProductCategory) => CATEGORY_PAGES.find((c) => c.kind === "category" && c.category === category)?.slug;
export const categoryHref = (category: ProductCategory) => {
  const slug = categorySlugFor(category);
  return slug ? `/category/${slug}` : `/shop?category=${category}`;
};

/** The products a category / collection page lists. */
export function productsForPage(page: CategoryPage, all: Product[]): { products: Product[]; matched: number } {
  const matched = page.kind === "category" ? all.filter((p) => p.category === page.category) : all.filter((p) => page.select?.(p));
  if (matched.length === 0 && page.fallbackToAll) return { products: all, matched: 0 };
  return { products: matched, matched: matched.length };
}

/** Should search engines index this page? Rule-based collections with nothing to show stay out of the sitemap. */
export function isIndexablePage(page: CategoryPage, all: Product[]): boolean {
  if (page.kind === "category" || page.fallbackToAll) return true;
  return productsForPage(page, all).matched > 0;
}
