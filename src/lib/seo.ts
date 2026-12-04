import type { Metadata } from "next";
import { SITE_INFO } from "@/lib/siteInfo";
import { WHATSAPP_NUMBER } from "@/lib/whatsapp";

/** Public site address. Defaults to the live domain; override with NEXT_PUBLIC_SITE_URL (e.g. for a staging site). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.dollnepal.shop").replace(/\/$/, "");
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

/** Shorten `text` to at most `max` characters at a word boundary, adding "…" when it was cut. */
export function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), Math.floor(max * 0.6))).replace(/[\s,;:–-]+$/, "")}…`;
}

/**
 * Builds a meta description of 150–160 characters: starts from `base` and adds the `fillers`
 * (extra facts, in order) while they fit; cuts at a word boundary if it's too long.
 */
export function fitDescription(base: string, fillers: string[] = [], min = 150, max = 160): string {
  let text = base.replace(/\s+/g, " ").trim();
  for (const f of fillers) {
    if (text.length >= min) break;
    const next = `${text} ${f}`;
    if (next.length <= max) text = next;
  }
  return text.length > max ? truncate(text, max) : text;
}

/** Every public page's metadata in one place: title, description, canonical, OpenGraph and Twitter card. */
export function pageMetadata(opts: {
  /** Page title WITHOUT the brand; the layout template adds " | DollNepal" (keep it under ~48 characters). */
  title: string;
  /** Use instead of `title` when the page sets its full title itself (home page, product pages). */
  absoluteTitle?: string;
  description: string;
  path: string;
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
}): Metadata {
  const fullTitle = opts.absoluteTitle ?? `${opts.title} | ${SITE_NAME}`;
  const image = opts.image ?? "/logo.jpg";
  return {
    title: opts.absoluteTitle ? { absolute: opts.absoluteTitle } : opts.title,
    description: opts.description,
    alternates: { canonical: opts.path },
    ...(opts.noindex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_NP",
      title: fullTitle,
      description: opts.description,
      url: opts.path,
      images: [{ url: image, alt: opts.imageAlt ?? `${SITE_NAME} – dolls, teddy bears and gifts in Nepal` }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: opts.description, images: [image] },
  };
}

/** The shop itself, in schema.org terms. Everything here is also visible on the site (footer / contact / help pages). */
export function storeJsonLd() {
  const sameAs = [SITE_INFO.instagramUrl, SITE_INFO.tiktokUrl, ...SITE_INFO.extraSocialUrls];
  return {
    "@type": ["Store", "OnlineStore", "Organization"],
    "@id": `${SITE_URL}/#store`,
    name: SITE_NAME,
    legalName: SITE_NAME,
    alternateName: ["Doll Nepal", "dollnepal", "@dollnepal.np"],
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: absoluteUrl("/logo.jpg"), width: 1254, height: 1254 },
    image: absoluteUrl("/logo.jpg"),
    description:
      "Online gift shop in Kathmandu, Nepal selling dolls, big teddy bears, rose and chocolate bouquets, tumblers and custom surprise gift boxes, delivered across Nepal.",
    slogan: "Cute gifts, dolls, love",
    telephone: SITE_INFO.phone,
    email: SITE_INFO.email,
    address: { "@type": "PostalAddress", addressLocality: "Kathmandu", addressCountry: "NP" },
    areaServed: "NP",
    priceRange: "NPR",
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "09:00",
      closes: "20:00",
    },
    currenciesAccepted: "NPR",
    paymentAccepted: "eSewa, Khalti, Bank transfer, Cash on delivery",
    sameAs,
    contactPoint: [
      { "@type": "ContactPoint", telephone: SITE_INFO.phone, email: SITE_INFO.email, contactType: "customer service", areaServed: "NP", availableLanguage: ["English", "Nepali"] },
      { "@type": "ContactPoint", contactType: "customer support", url: `https://wa.me/${WHATSAPP_NUMBER}`, telephone: SITE_INFO.phone, areaServed: "NP", availableLanguage: ["English", "Nepali"], description: "WhatsApp" },
    ],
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
