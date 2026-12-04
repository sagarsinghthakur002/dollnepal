import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const OCCASIONS = [
  { href: "/category/valentine-gifts", label: "Valentine gifts", note: "Roses, teddies & chocolate" },
  { href: "/category/birthday-surprise", label: "Birthday surprise", note: "Combos, dolls & bouquets" },
  { href: "/category/anniversary-gifts", label: "Anniversary gifts", note: "Bouquets & big teddies" },
  { href: "/category/gifts-for-her", label: "Gifts for her", note: "Bouquets, dolls & tumblers" },
  { href: "/category/gifts-for-him", label: "Gifts for him", note: "Tumblers & gift combos" },
  { href: "/send-gifts-to-nepal", label: "Surprise from abroad", note: "Plan it from anywhere" },
];

const COLLECTIONS = [
  { href: "/category/dolls", label: "Cute dolls in Nepal" },
  { href: "/category/big-teddy", label: "Big & giant teddy" },
  { href: "/category/rose-bouquet", label: "Rose bouquet" },
  { href: "/category/chocolate-bouquet", label: "Chocolate bouquet" },
  { href: "/category/tumblers", label: "Aesthetic tumblers" },
  { href: "/category/combos", label: "Surprise gift combos" },
];

/** Internal-linking hub: server-rendered links to every occasion and collection landing page. */
export default function OccasionHub() {
  return (
    <section aria-labelledby="occasion-hub-heading" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <h2 id="occasion-hub-heading" className="font-display text-2xl font-semibold text-neutral-900 sm:text-3xl">
        Shop by Occasion &amp; Collection in Nepal
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-neutral-500">
        Find the right gift for her or him, whether it&apos;s a Valentine, birthday or anniversary surprise, and have it delivered across Nepal.
      </p>

      <h3 className="mt-6 text-sm font-semibold uppercase tracking-wide text-neutral-500">By occasion</h3>
      <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
        {OCCASIONS.map((o) => (
          <li key={o.href}>
            <Link
              href={o.href}
              className="group flex min-h-16 items-center justify-between gap-2 rounded-2xl bg-white p-4 ring-1 ring-black/5 transition hover:ring-brand-pink-300"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-neutral-900">{o.label}</span>
                <span className="mt-0.5 block text-xs text-neutral-500">{o.note}</span>
              </span>
              <ArrowUpRight size={16} className="shrink-0 text-neutral-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>

      <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-neutral-500">By collection</h3>
      <ul className="mt-3 flex flex-wrap gap-2">
        {COLLECTIONS.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="inline-flex min-h-11 items-center rounded-full bg-white px-4 py-2 text-sm font-semibold text-neutral-700 ring-1 ring-neutral-200 hover:ring-brand-pink-300">
              {c.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
