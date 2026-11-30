import { SITE_INFO } from "@/lib/siteInfo";

/** Public site address. Set NEXT_PUBLIC_SITE_URL in production (e.g. https://dollnepal.vercel.app). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export const SITE_NAME = "DollNepal";

export const absoluteUrl = (pathOrUrl: string): string =>
  /^https?:\/\//.test(pathOrUrl) ? pathOrUrl : `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;

/** JSON for a <script type="application/ld+json">, with "<" escaped so content can never close the tag early. */
export const jsonLd = (data: unknown): string => JSON.stringify(data).replace(/</g, "\\u003c");

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** The shop itself, in schema.org terms. Everything here is also visible on the site (footer / contact / help pages). */
export function storeJsonLd() {
  return {
    "@type": ["Store", "OnlineStore"],
    "@id": `${SITE_URL}/#store`,
    name: SITE_NAME,
    alternateName: ["Doll Nepal", "dollnepal"],
    url: SITE_URL,
    logo: absoluteUrl("/logo.jpg"),
    image: absoluteUrl("/logo.jpg"),
    description:
      "Online gift shop in Kathmandu, Nepal selling dolls, teddy and plush toys, gift bouquets, gift boxes and combo hampers, delivered across Nepal.",
    telephone: SITE_INFO.phone,
    email: SITE_INFO.email,
    address: { "@type": "PostalAddress", addressLocality: "Kathmandu", addressCountry: "NP" },
    areaServed: { "@type": "Country", name: "Nepal" },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "09:00",
      closes: "20:00",
    },
    currenciesAccepted: "NPR",
    paymentAccepted: "eSewa, Khalti, Bank transfer, Cash on delivery",
    sameAs: [SITE_INFO.instagramUrl, SITE_INFO.tiktokUrl],
    contactPoint: { "@type": "ContactPoint", telephone: SITE_INFO.phone, email: SITE_INFO.email, contactType: "customer service", areaServed: "NP", availableLanguage: ["English", "Nepali"] },
  };
}

export function websiteJsonLd() {
  return {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "en-NP",
    publisher: { "@id": `${SITE_URL}/#store` },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/shop?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}
