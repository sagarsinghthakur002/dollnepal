import type { Metadata } from "next";
import Hero from "@/components/Hero";
import HomeFaq from "@/components/HomeFaq";
import CategoryShowcase from "@/components/CategoryShowcase";
import HowItWorks from "@/components/HowItWorks";
import SendFromAbroadBanner from "@/components/SendFromAbroadBanner";
import InstagramFollow from "@/components/InstagramFollow";
import TrendingSection from "@/components/TrendingSection";
import { getAllProducts, getTrendingProducts } from "@/lib/data/products";
import { getHeroSettings } from "@/lib/data/settings";

// Static, refreshed every minute and immediately after an admin edit (fast first paint, still up to date).
export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: "DollNepal – Buy Dolls, Teddy & Gifts Online in Nepal" },
  description:
    "Buy dolls, teddy plush, gift bouquets and combo hampers online in Nepal. Order from Kathmandu, pay by eSewa, Khalti or bank QR, delivery across Nepal via NCM & Upaya.",
  alternates: { canonical: "/", languages: { "en-NP": "/" } },
  openGraph: {
    type: "website",
    title: "DollNepal – Buy Dolls, Teddy & Gifts Online in Nepal",
    description: "Dolls, teddy plush, gift bouquets and combo hampers from Kathmandu, delivered across Nepal.",
    url: "/",
    locale: "en_NP",
    images: ["/logo.jpg"],
  },
};

export default async function HomePage() {
  const [trending, products, hero] = await Promise.all([
    getTrendingProducts(4),
    getAllProducts(),
    getHeroSettings(),
  ]);

  return (
    <main>
      <Hero backgroundUrl={hero.imageUrl} mobileBackgroundUrl={hero.mobileImageUrl} />

      <CategoryShowcase products={products} />

      <TrendingSection products={trending} />

      <HowItWorks />

      <SendFromAbroadBanner />

      <HomeFaq />

      <InstagramFollow />
    </main>
  );
}
