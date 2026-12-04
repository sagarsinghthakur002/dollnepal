import Link from "next/link";
import FaqList from "@/components/FaqList";
import { AEO_FAQ, pickFaq } from "@/lib/faq";

// The four core customer questions + tumbler + delivery/tracking.
const FAQ = pickFaq(AEO_FAQ, [0, 1, 2, 3, 4, 5]);

/** Answer-first FAQ for the home page (also emitted as FAQPage structured data). */
export default function HomeFaq() {
  return (
    <section aria-labelledby="home-faq-heading" className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h2 id="home-faq-heading" className="font-display text-2xl font-semibold text-neutral-900 sm:text-3xl">
        Gifts in Nepal: quick answers
      </h2>
      <p className="mb-5 mt-1 text-sm text-neutral-500">
        Ordering, delivery and payment at DollNepal. More in the{" "}
        <Link href="/help" className="font-semibold text-brand-purple-600 hover:underline">Help centre</Link> or our{" "}
        <Link href="/send-gifts-to-nepal" className="font-semibold text-brand-purple-600 hover:underline">guide to sending gifts to Nepal</Link>.
      </p>
      <FaqList items={FAQ} />
    </section>
  );
}
