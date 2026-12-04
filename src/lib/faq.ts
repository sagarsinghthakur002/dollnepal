import type { FaqItem } from "@/components/FaqList";

/**
 * Answer-first Q&As (40–60 words each) shown on the home page, /shop and /send-gifts-to-nepal.
 * Each page that shows them also emits matching FAQPage structured data (see FaqList).
 */
export const AEO_FAQ: FaqItem[] = [
  {
    q: "Where can I buy a cute doll or big teddy in Nepal with home delivery?",
    a: "DollNepal, an online gift shop in Kathmandu, sells cute dolls, plush toys and big teddy bears with home delivery across Nepal. Choose your doll or giant teddy, pay by eSewa, Khalti, bank QR or cash on delivery, and Nepal Can Move or Upaya brings it to your door.",
  },
  {
    q: "How can I send a surprise gift, rose bouquet, or chocolate bouquet to Nepal from abroad?",
    a: "Pick a gift on DollNepal, enter the receiver's name, phone number and address at checkout, then pay online from anywhere. Message us on WhatsApp for bank transfer or remittance options. We pack your surprise gift, rose bouquet or chocolate bouquet and deliver it in Nepal, so the receiver pays nothing.",
  },
  {
    q: "What are the best Valentine, birthday, and anniversary gifts for her or him in Nepal?",
    a: "Popular choices at DollNepal include rose and chocolate bouquets, big teddy bears and cute dolls for her, plus aesthetic tumblers and gift combos for him. Combo hampers suit birthdays and anniversaries, and surprise gift boxes work for Valentine's Day. Browse each collection to see current prices in NPR.",
  },
  {
    q: "Does DollNepal deliver outside Kathmandu Valley and accept QR payments?",
    a: "Yes. DollNepal delivers across Nepal, including outside Kathmandu Valley, with Nepal Can Move (NCM) and Upaya, and checkout shows the delivery price for your area. You can pay by scanning eSewa, Khalti or bank QR codes and uploading the screenshot, or choose cash on delivery.",
  },
  {
    q: "Where can I buy an aesthetic tumbler in Nepal?",
    a: "DollNepal sells aesthetic and insulated tumblers online from Kathmandu, and they make easy bottle gifts for her or him. Open the Tumbler collection, check the colours and price in NPR on each product page, add your pick to the cart and check out. We deliver across Nepal.",
  },
  {
    q: "How much does delivery cost, and how do I track my order?",
    a: "Checkout shows the exact delivery price for your area before you pay: one base rate for parcels up to 2 kg, with the base rate added again for each extra kilogram. After dispatch, enter your Order ID, which starts with DN, on the Track Order page to follow your parcel.",
  },
];

/** Picks FAQ items by position (keeps each page's list in the order given). */
export const pickFaq = (items: FaqItem[], indexes: number[]): FaqItem[] => indexes.map((i) => items[i]).filter(Boolean);
