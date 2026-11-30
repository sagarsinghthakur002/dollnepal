import type { FaqItem } from "@/components/FaqList";
import { SITE_INFO } from "@/lib/siteInfo";
import type { ProductCategory } from "@/lib/types";

export interface CategoryPage {
  slug: string;
  category: ProductCategory;
  /** Short label for links and breadcrumbs. */
  label: string;
  /** <title> without the brand suffix (the layout template adds " | DollNepal"). */
  metaTitle: string;
  metaDescription: string;
  h1: string;
  /** Answer-first opening paragraph, visible on the page. */
  intro: string;
  faq: FaqItem[];
}

const delivery = `Usually ${SITE_INFO.deliveryTime.insideValley} inside Kathmandu Valley and ${SITE_INFO.deliveryTime.outsideValley} elsewhere in Nepal once your payment is confirmed. We deliver with Nepal Can Move (NCM) and Upaya.`;
const pay = "You can pay with eSewa, Khalti or a bank transfer by scanning the QR code at checkout and uploading your payment screenshot. Cash on delivery is also available: you pay the delivery fee online and the product price in cash.";
const surprise = "Yes. At checkout enter the receiver's name, phone number and address and we deliver it to them. If you pay in full online, the receiver pays nothing at the door.";

export const CATEGORY_PAGES: CategoryPage[] = [
  {
    slug: "dolls",
    category: "Doll",
    label: "Dolls",
    metaTitle: "Buy Dolls & Teddy Plush in Nepal",
    metaDescription:
      "Shop cute dolls and soft teddy plush toys online in Nepal. Ordered from Kathmandu, delivered across Nepal by NCM and Upaya. Pay by eSewa, Khalti or bank QR.",
    h1: "Dolls & plush toys in Nepal",
    intro:
      "DollNepal sells cute dolls and soft plush toys, including teddies, from Kathmandu. Order online, pay by eSewa, Khalti or bank QR, and we deliver across Nepal with Nepal Can Move or Upaya.",
    faq: [
      {
        q: "Where can I buy a doll or teddy in Nepal?",
        a: "You can order dolls and plush toys online from DollNepal, a gift shop in Kathmandu. Pick one from this page, add it to your cart and check out. Each product page shows its price, colours and stock; message us on WhatsApp if you're after a specific size.",
      },
      { q: "Can I send a doll as a surprise gift in Nepal?", a: surprise },
      { q: "How long does delivery take?", a: delivery },
    ],
  },
  {
    slug: "bouquets",
    category: "Bouquet",
    label: "Bouquets",
    metaTitle: "Gift Bouquets in Nepal – Order Online",
    metaDescription:
      "Order gift bouquets online in Nepal for birthdays, anniversaries and surprises. From Kathmandu, delivered across Nepal by NCM and Upaya. Pay by eSewa, Khalti or bank QR.",
    h1: "Gift bouquets in Nepal",
    intro:
      "DollNepal's gift bouquets make an easy surprise for birthdays, anniversaries and special days. Order online from Kathmandu and we deliver across Nepal with Nepal Can Move or Upaya.",
    faq: [
      { q: "How do I order a bouquet to be delivered in Nepal?", a: "Choose a bouquet on this page, add it to your cart and enter the receiver's name, phone number and delivery address at checkout. You'll see the delivery price for their area before you pay." },
      { q: "Can I send a bouquet as a surprise?", a: surprise },
      { q: "How can I pay?", a: pay },
    ],
  },
  {
    slug: "gifts",
    category: "Gifts",
    label: "Gifts",
    metaTitle: "Gifts in Nepal – Surprise Gift Boxes Online",
    metaDescription:
      "Find gifts in Nepal: curated gift boxes and surprise presents from Kathmandu, delivered across Nepal by NCM and Upaya. Pay by eSewa, Khalti or bank QR.",
    h1: "Gifts & surprise gift boxes in Nepal",
    intro:
      "Looking for a gift in Nepal? DollNepal offers curated gift boxes and surprise presents, packed in Kathmandu and delivered across Nepal with Nepal Can Move or Upaya.",
    faq: [
      { q: "Where can I buy a surprise gift online in Nepal?", a: "DollNepal is an online gift shop in Kathmandu. Choose a gift on this page, check out with the receiver's details, pay by QR and we ship it to them." },
      { q: "Can I send a gift to someone else in Nepal?", a: surprise },
      { q: "How long does delivery take?", a: delivery },
    ],
  },
  {
    slug: "combos",
    category: "Combo",
    label: "Combos",
    metaTitle: "Gift Combos & Hampers in Nepal",
    metaDescription:
      "Gift combos and hampers in Nepal, such as doll and bouquet bundles. From Kathmandu, delivered across Nepal by NCM and Upaya. Pay by eSewa, Khalti or bank QR.",
    h1: "Gift combos & hampers in Nepal",
    intro:
      "DollNepal's combo sets bundle gifts together, like a doll with a bouquet, so one order covers the whole surprise. Order online from Kathmandu and we deliver across Nepal with Nepal Can Move or Upaya.",
    faq: [
      { q: "What is in a gift combo?", a: "Combos bundle items such as a doll and a bouquet into one gift. Each combo's page lists what's included, its price and its stock." },
      { q: "Can I send a combo as a surprise?", a: surprise },
      { q: "How can I pay?", a: pay },
    ],
  },
];

export const categoryBySlug = (slug: string) => CATEGORY_PAGES.find((c) => c.slug === slug);
export const categorySlugFor = (category: ProductCategory) => CATEGORY_PAGES.find((c) => c.category === category)?.slug;
export const categoryHref = (category: ProductCategory) => {
  const slug = categorySlugFor(category);
  return slug ? `/category/${slug}` : `/shop?category=${category}`;
};
