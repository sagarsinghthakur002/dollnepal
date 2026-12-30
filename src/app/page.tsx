import type { Metadata } from "next";
import Hero from "@/components/Hero";
import CategoryShowcase from "@/components/CategoryShowcase";
import HowItWorks from "@/components/HowItWorks";
import SendFromAbroadBanner from "@/components/SendFromAbroadBanner";
import InstagramFollow from "@/components/InstagramFollow";
import TrendingSection from "@/components/TrendingSection";
import { getAllProducts, getTrendingProducts } from "@/lib/data/products";
import { getHeroSettings } from "@/lib/data/settings";
import { getHomepageContent } from "@/lib/data/homepage";
import { liveCopy } from "@/lib/homepage";
import { fitDescription, pageMetadata } from "@/lib/seo";

// Static, refreshed every minute and immediately after an admin edit (fast first paint, still up to date).
export const revalidate = 60;

export const metadata: Metadata = {
  ...pageMetadata({
    title: "DollNepal",
    absoluteTitle: "DollNepal – Doll, Teddy & Gift Shop in Nepal",
    description: fitDescription(
      "Buy cute dolls, big teddy bears, rose and chocolate bouquets, tumblers and surprise gifts online in Nepal.",
      ["Delivery across Nepal via NCM & Upaya.", "Pay by eSewa, Khalti or bank QR, or cash on delivery.", "Order online from Kathmandu.", "Prices in NPR."]
    ),
    path: "/",
  }),
};

export default async function HomePage() {
  const [trending, products, hero, homepage] = await Promise.all([
    getTrendingProducts(4),
    getAllProducts(),
    getHeroSettings(),
    getHomepageContent(),
  ]);

  return (
    <main>
      <Hero backgroundUrl={hero.imageUrl} mobileBackgroundUrl={hero.mobileImageUrl} copy={liveCopy(homepage)} showCopy={homepage.visible} />

      <CategoryShowcase products={products} />

      <TrendingSection products={trending} />

      <HowItWorks />

      <SendFromAbroadBanner />

      <InstagramFollow />
    </main>
  );
}
