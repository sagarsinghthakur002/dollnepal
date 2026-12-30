import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LazyWidgets from "@/components/LazyWidgets";
import { CartProvider } from "@/components/cart/CartContext";
import { SITE_URL, jsonLd, storeJsonLd, websiteJsonLd } from "@/lib/seo";

// Fonts are stored in ./fonts, so builds never depend on downloading from Google Fonts.
const fredoka = localFont({ src: "./fonts/fredoka-latin-wght-normal.woff2", weight: "300 700", variable: "--font-fredoka", display: "swap" });
const manrope = localFont({ src: "./fonts/manrope-latin-wght-normal.woff2", weight: "200 800", variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "DollNepal – Buy Dolls, Teddy & Gifts Online in Nepal",
    template: "%s | DollNepal",
  },
  description:
    "Buy cute dolls, big teddy bears, rose and chocolate bouquets, tumblers and surprise gifts online in Nepal. Delivery across Nepal via NCM & Upaya. Prices in NPR.",
  keywords: [
    "DollNepal",
    "doll nepal",
    "doll in nepal",
    "plush doll nepal",
    "cute doll in nepal",
    "teddy in nepal",
    "big teddy in nepal",
    "giant teddy bear nepal",
    "teddy bear price in nepal",
    "rose bouquet in nepal",
    "chocolate bouquet in nepal",
    "tumbler in nepal",
    "aesthetic tumbler nepal",
    "gift in nepal",
    "surprise plan from abroad",
    "send gifts to nepal from abroad",
    "gift for her in nepal",
    "gift for him in nepal",
    "valentine gift in nepal",
    "birthday surprise nepal",
    "anniversary gift nepal",
  ],
  // Pages set their own canonical URL, OpenGraph url and title.
  openGraph: {
    type: "website",
    siteName: "DollNepal",
    locale: "en_NP",
    images: ["/logo.jpg"],
  },
  twitter: { card: "summary_large_image", images: ["/logo.jpg"] },
  icons: { icon: "/logo.jpg", apple: "/icons/apple-touch-icon.png" },
  applicationName: "DollNepal",
  appleWebApp: { capable: true, title: "DollNepal", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  // iOS Safari / iOS home-screen apps
  other: {
    "apple-mobile-web-app-capable": "yes",
    "mobile-web-app-capable": "yes",
    "geo.region": "NP",
    "geo.placename": "Kathmandu",
  },
};

export const viewport: Viewport = {
  themeColor: "#d31b70",
  width: "device-width",
  viewportFit: "cover", // lets sticky bars respect the phone's home-indicator safe area
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const structuredData = { "@context": "https://schema.org", "@graph": [storeJsonLd(), websiteJsonLd()] };

  return (
    <html lang="en" className={`${fredoka.variable} ${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
        />
        <CartProvider>
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
          <LazyWidgets />
        </CartProvider>
      </body>
    </html>
  );
}
