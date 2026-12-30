import Link from "next/link";
import Image, { getImageProps } from "next/image";
import { Sparkles, MessageCircle } from "lucide-react";
import { buildGeneralWhatsAppLink } from "@/lib/whatsapp";
import { HERO_FALLBACK_COLOR } from "@/lib/constants";
import HeroTitle from "@/components/HeroTitle";
import type { HeroCopy } from "@/lib/homepage";

/**
 * Full-width, full-cover hero. The background is the festival banner set in
 * Admin -> Hero banner. Phones (< md) get the dedicated mobile banner when one is set;
 * tablets/desktops get the desktop banner; with only one of them set, that one is used everywhere.
 * Without any banner it falls back to solid #2C3480.
 * A dark gradient overlay keeps the white text readable on any image.
 */
export default function Hero({
  backgroundUrl,
  mobileBackgroundUrl,
  copy,
  showCopy,
}: {
  copy: HeroCopy;
  showCopy: boolean;
  backgroundUrl?: string | null;
  mobileBackgroundUrl?: string | null;
}) {
  const desktopSrc = backgroundUrl || mobileBackgroundUrl || null;
  // A separate phone source is only needed when it differs from what the <img> already shows.
  const mobileSrc = mobileBackgroundUrl && mobileBackgroundUrl !== desktopSrc ? mobileBackgroundUrl : null;

  // Optimised, responsive images for our own storage (Vercel Blob); other pasted https URLs are served as-is.
  const common = { alt: "DollNepal – dolls, teddy bears, bouquets and gifts in Nepal", fill: true, priority: true, sizes: "100vw", quality: 70 } as const;
  const unopt = (url: string) => !/^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(url);
  const desktopProps = desktopSrc ? getImageProps({ ...common, src: desktopSrc, unoptimized: unopt(desktopSrc) }).props : null;
  const mobileProps = mobileSrc ? getImageProps({ ...common, src: mobileSrc, unoptimized: unopt(mobileSrc) }).props : null;

  return (
    <section
      className="relative isolate w-full overflow-hidden"
      style={{ backgroundColor: HERO_FALLBACK_COLOR }}
    >
      {desktopProps && (
        // <picture> art direction: phones (< md) get the mobile banner when one is set, everything else the desktop one.
        <picture>
          {mobileProps && <source media="(max-width: 767px)" srcSet={mobileProps.srcSet ?? mobileProps.src} sizes="100vw" />}
          <img {...desktopProps} alt={common.alt} fetchPriority="high" className="-z-20 object-cover" />
        </picture>
      )}
      {/* Contrast overlay: darker behind the text (left / bottom on mobile), lighter over the picture. */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/45 to-black/25 md:bg-gradient-to-r md:from-black/70 md:via-black/45 md:to-black/15" />

      <div className="relative mx-auto grid min-h-[28rem] max-w-7xl gap-10 px-4 pb-14 pt-36 sm:px-6 md:min-h-[34rem] md:grid-cols-2 md:items-center md:pb-20 md:pt-40 lg:px-8">
        <div className="text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-purple-600 shadow-card ring-1 ring-brand-purple-100">
            <Sparkles size={14} className="text-brand-gold-500" />
            Nepal&apos;s cutest gifting spot
          </span>

          {showCopy ? (
            <>
              <h1 className="mt-5 break-words font-display text-4xl font-semibold leading-tight text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.35)] sm:text-5xl">
                <HeroTitle title={copy.title} highlight={copy.highlight} />
              </h1>

              <p className="mt-4 max-w-md whitespace-pre-line break-words text-base leading-relaxed text-white/90 [text-shadow:0_1px_8px_rgba(0,0,0,0.35)]">
                {copy.description}
              </p>
            </>
          ) : (
            <h1 className="sr-only">DollNepal gift shop in Nepal</h1>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/shop"
              className="inline-flex min-h-12 items-center gap-2 rounded-full brand-gradient-bg px-7 py-3.5 text-sm font-semibold text-white shadow-soft ring-2 ring-white/30 transition-transform hover:scale-105"
            >
              Explore the Shop
            </Link>
            <a
              href={buildGeneralWhatsAppLink("Hello DollNepal! I would like to know more about your gifts and dolls.")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-brand-purple-700 shadow-soft transition-colors hover:bg-brand-cream-100"
            >
              <MessageCircle size={18} />
              Chat on WhatsApp
            </a>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 text-sm text-white/85">
            <div>
              <p className="font-display text-2xl font-semibold text-white">500+</p>
              <p>Happy customers</p>
            </div>
            <div className="h-8 w-px bg-white/30" />
            <div>
              <p className="font-display text-2xl font-semibold text-white">4.9★</p>
              <p>Loved on Instagram</p>
            </div>
            <div className="h-8 w-px bg-white/30" />
            <div>
              <p className="font-display text-2xl font-semibold text-white">Nepal-wide</p>
              <p>&amp; diaspora shipping</p>
            </div>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm md:max-w-md">
          <div className="rounded-[2.5rem] border-4 border-white bg-white p-3 shadow-soft">
            <Image
              src="/roshani.jpeg"
              alt="DollNepal — cute gifts, dolls and love"
              width={480}
              height={480}
              className="aspect-square w-full rounded-[2rem] object-cover"
              priority
            />
          </div>
          <Link
            href="/trending"
            className="absolute -bottom-5 -left-3 rounded-2xl bg-white px-4 py-3 shadow-card ring-1 ring-brand-gold-200 sm:-left-8"
          >
            <p className="text-xs font-semibold text-brand-gold-600">🔥 Trending now</p>
            <p className="font-display text-sm font-semibold text-neutral-800">See what&apos;s hot →</p>
          </Link>
        </div>
      </div>
    </section>
  );
}
