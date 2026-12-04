import { CATEGORY_PAGES, isIndexablePage } from "@/lib/categories";
import { formatNPR } from "@/lib/currency";
import { getAllProducts } from "@/lib/data/products";
import { getFinalPrice } from "@/lib/pricing";
import { SITE_URL, absoluteUrl } from "@/lib/seo";
import { SITE_INFO } from "@/lib/siteInfo";
import { isProductSoldOut } from "@/lib/stock";

export const revalidate = 3600;

/**
 * /llms.txt: a plain-text briefing for AI assistants and answer engines (llmstxt.org format).
 * Served at /llms.txt (a route, not a static file, so the product list and prices always match the shop).
 * Facts only, taken from the same settings the site itself shows.
 */
export async function GET() {
  const products = await getAllProducts().catch(() => []);
  const inStock = products.filter((p) => !isProductSoldOut(p));

  const prices = inStock.map((p) => getFinalPrice(p.price, p.discountPercent)).filter((n) => n > 0);
  const priceLine = prices.length
    ? `- Prices: in Nepali rupees (NPR); the current range is ${formatNPR(Math.min(...prices))} to ${formatNPR(Math.max(...prices))}, and each product page shows its exact price`
    : "- Prices: in Nepali rupees (NPR); each product page shows its exact price";
  const pages = CATEGORY_PAGES.filter((c) => isIndexablePage(c, products));

  const lines = [
    "# DollNepal",
    "",
    "> DollNepal (dollnepal.shop) is an online gift shop based in Kathmandu, Nepal. It sells cute dolls and plush toys, big teddy bears, rose bouquets, chocolate bouquets, aesthetic tumblers and custom surprise gift boxes and combos. It delivers across Nepal, inside and outside Kathmandu Valley, with Nepal Can Move (NCM) and Upaya Services, and plans surprise gifts for Nepalis living abroad. Prices are in Nepali rupees (NPR).",
    "",
    "## What DollNepal sells",
    "- Dolls and plush toys, including big and giant teddy bears",
    "- Rose bouquets and chocolate bouquets",
    "- Tumblers: insulated and aesthetic tumblers, popular as bottle gifts",
    "- Surprise gift combos, hampers and custom surprise gift boxes",
    "- Gifts for occasions: Valentine's Day, birthdays and anniversaries, for her or for him",
    "",
    "## Key facts",
    `- Location: ${SITE_INFO.location}`,
    `- Shop hours: ${SITE_INFO.hours}`,
    priceLine,
    "- Payment: eSewa, Khalti or bank transfer (Prabhu Bank) by scanning a QR code and uploading the payment screenshot at checkout. Cash on delivery is also available: the delivery fee is paid online and the product price in cash to the rider",
    `- Delivery: all of Nepal via Nepal Can Move (NCM) and Upaya Services; usually ${SITE_INFO.deliveryTime.insideValley} inside Kathmandu Valley and ${SITE_INFO.deliveryTime.outsideValley} outside it, once payment is confirmed. Home delivery or NCM branch pickup`,
    "- Delivery price: shown at checkout for the chosen area; one base rate up to 2 kg, with the base rate added again for each extra kg",
    "- Surprise gifts from abroad: customers living abroad pick a gift, enter the receiver's name, phone number and address, and pay online; the receiver pays nothing at delivery. WhatsApp is used to share payment options such as bank transfer or remittance",
    "- Ordering: on the website, or by WhatsApp",
    `- Contact: ${SITE_INFO.phone} (phone and WhatsApp), ${SITE_INFO.email}`,
    `- Instagram: ${SITE_INFO.instagramUrl}`,
    "",
    "## Main pages",
    `- [Shop everything](${SITE_URL}/shop): search and filter all products by category, price and stock`,
    `- [Send gifts to Nepal from abroad](${SITE_URL}/send-gifts-to-nepal): how overseas customers plan a surprise, order and pay`,
    `- [Trending](${SITE_URL}/trending): the most popular products right now`,
    `- [Help centre](${SITE_URL}/help): ordering, payment, delivery rates, tracking and returns`,
    `- [Track an order](${SITE_URL}/track): look up an order by Order ID (DN-…), NCM or Upaya tracking ID`,
    `- [Contact](${SITE_URL}/contact)`,
    "",
    "## Categories and collections",
    ...pages.map((c) => `- [${c.label}](${absoluteUrl(`/category/${c.slug}`)}): ${c.intro}`),
    "",
    "## Products",
    ...(inStock.length
      ? inStock.slice(0, 40).map((p) => `- [${p.name}](${absoluteUrl(`/product/${p.id}`)}): ${p.category}, ${formatNPR(getFinalPrice(p.price, p.discountPercent))}`)
      : ["- See the shop for the current range."]),
    "",
    "## Optional",
    `- [Terms of sale](${SITE_URL}/terms)`,
    `- [Privacy policy](${SITE_URL}/privacy)`,
    `- [Sitemap](${SITE_URL}/sitemap.xml)`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
