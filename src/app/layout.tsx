import type { Metadata, Viewport } from "next";
import { Fredoka, Manrope } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppFloatButton from "@/components/WhatsAppFloatButton";
import PwaRegister from "@/components/PwaRegister";
import { CartProvider } from "@/components/cart/CartContext";
import { SITE_URL, jsonLd, storeJsonLd, websiteJsonLd } from "@/lib/seo";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-fredoka", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "DollNepal – Buy Dolls, Teddy & Gifts Online in Nepal",
    template: "%s | DollNepal",
  },
  description:
    "Buy dolls, teddy plush, gift bouquets and combo hampers online in Nepal. Order from Kathmandu, pay by eSewa, Khalti or bank QR, delivery across Nepal via NCM & Upaya.",
  keywords: [
    "doll in Nepal",
    "dollnepal",
    "gift in Nepal",
    "surprise gift in Nepal",
    "teddy in Nepal",
    "big teddy Nepal",
    "plush toys Nepal",
    "gift combo Nepal",
    "gift bouquet Nepal",
    "online gift shop Kathmandu",
    "send gifts to Nepal",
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
          <WhatsAppFloatButton />
          <PwaRegister />
        </CartProvider>
      </body>
    </html>
  );
}
