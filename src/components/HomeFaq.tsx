import Link from "next/link";
import FaqList, { type FaqItem } from "@/components/FaqList";
import { SITE_INFO } from "@/lib/siteInfo";

const FAQ: FaqItem[] = [
  {
    q: "Where can I buy dolls and gifts online in Nepal?",
    a: "DollNepal is an online gift shop in Kathmandu. We sell dolls, teddy and plush toys, gift bouquets, gift boxes and combo hampers. Add your picks to the cart, check out, pay by eSewa, Khalti or bank QR, and we deliver across Nepal.",
  },
  {
    q: "Do you deliver across Nepal?",
    a: `Yes. We ship with Nepal Can Move (NCM) and Upaya Services. Delivery usually takes ${SITE_INFO.deliveryTime.insideValley} inside Kathmandu Valley and ${SITE_INFO.deliveryTime.outsideValley} elsewhere in Nepal once your payment is confirmed.`,
  },
  {
    q: "How much does delivery cost?",
    a: "Checkout shows the exact delivery price for your area before you pay. Parcels up to 2 kg pay one base rate; heavier parcels pay the base rate again for every extra kg.",
  },
  {
    q: "How can I send a surprise gift to someone in Nepal?",
    a: "Choose a gift, then at checkout enter the receiver's name, phone number and address. If you pay in full online, the receiver pays nothing when it arrives. Living abroad? See our guide to sending gifts to Nepal.",
  },
  {
    q: "Which payment methods do you accept?",
    a: "eSewa, Khalti and bank transfer (Prabhu Bank): scan the QR at checkout and upload your payment screenshot. You can also choose cash on delivery by paying the delivery fee online and the product price in cash.",
  },
  {
    q: "How do I track my order?",
    a: "Open Track Order and enter your Order ID (it starts with DN-), or your NCM or Upaya tracking ID. Orders you place on a device also appear under My Orders.",
  },
];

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
