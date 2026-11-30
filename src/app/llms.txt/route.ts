import { CATEGORY_PAGES } from "@/lib/categories";
import { formatNPR } from "@/lib/currency";
import { getAllProducts } from "@/lib/data/products";
import { getFinalPrice } from "@/lib/pricing";
import { SITE_URL, absoluteUrl } from "@/lib/seo";
import { SITE_INFO } from "@/lib/siteInfo";
import { isProductSoldOut } from "@/lib/stock";

export const revalidate = 3600;

/**
 * /llms.txt: a plain-text briefing for AI assistants and answer engines (llmstxt.org format).
 * Facts only, taken from the same settings the site itself shows.
 */
export async function GET() {
  const products = await getAllProducts().catch(() => []);
  const inStock = products.filter((p) => !isProductSoldOut(p));

  const lines = [
    "# DollNepal",
    "",
    "> DollNepal is an online gift shop based in Kathmandu, Nepal. It sells dolls, teddy and plush toys, gift bouquets, gift boxes and combo hampers, delivered across Nepal by Nepal Can Move (NCM) and Upaya Services, and can be ordered from abroad for family in Nepal. Prices are in Nepali rupees (NPR).",
    "",
    "## Key facts",
    `- Location: ${SITE_INFO.location}`,
    `- Shop hours: ${SITE_INFO.hours}`,
    `- Delivery: all of Nepal via Nepal Can Move (NCM) and Upaya Services; usually ${SITE_INFO.deliveryTime.insideValley} inside Kathmandu Valley and ${SITE_INFO.deliveryTime.outsideValley} elsewhere, after payment is confirmed`,
    "- Delivery price: shown at checkout for the delivery area; one base rate up to 2 kg, the base rate added again for each extra kg",
    "- Payment: eSewa, Khalti or bank transfer (Prabhu Bank) by QR code, with a payment screenshot uploaded at checkout; cash on delivery is available (delivery fee paid online, product price in cash)",
    "- Ordering: on the website, or by WhatsApp",
    `- Contact: ${SITE_INFO.phone} (phone and WhatsApp), ${SITE_INFO.email}`,
    `- Instagram: ${SITE_INFO.instagramUrl}`,
    "",
    "## Main pages",
    `- [Shop everything](${SITE_URL}/shop): search and filter all products by category, price (Rs. 0 to 20,000) and stock`,
    ...CATEGORY_PAGES.map((c) => `- [${c.label}](${absoluteUrl(`/category/${c.slug}`)}): ${c.intro}`),
    `- [Trending](${SITE_URL}/trending): the most popular products right now`,
    `- [Send gifts to Nepal from abroad](${SITE_URL}/send-gifts-to-nepal): how overseas customers order and pay`,
    `- [Help centre](${SITE_URL}/help): ordering, payment, delivery rates, tracking and returns`,
    `- [Track an order](${SITE_URL}/track): look up an order by Order ID (DN-…), NCM or Upaya tracking ID`,
    `- [Contact](${SITE_URL}/contact)`,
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
