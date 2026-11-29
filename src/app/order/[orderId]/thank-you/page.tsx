import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BadgeCheck, ArrowRight, ImageIcon } from "lucide-react";
import DownloadInvoiceButton from "@/components/order/DownloadInvoiceButton";
import RememberOrder from "@/components/order/RememberOrder";
import { PaymentBadge, ShippingBadge } from "@/components/order/StatusBadge";
import { formatNPR } from "@/lib/currency";
import { getOrderById } from "@/lib/data/orders";
import { SITE_INFO } from "@/lib/siteInfo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Thank you for your order",
  robots: { index: false, follow: false },
};

export default async function ThankYouPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  const order = await getOrderById(orderId);
  if (!order) notFound();
  // Only show the thank-you page once payment has actually been submitted.
  if (order.paymentStatus === "unpaid") redirect(`/order/${order.orderId}`);

  const verified = order.paymentStatus === "paid";

  const nextSteps = [
    verified
      ? "Payment verified. Thank you!"
      : `We check your screenshot and confirm on WhatsApp (shop hours: ${SITE_INFO.hours.toLowerCase()}).`,
    "We pack your order and hand it to the courier.",
    "Follow your parcel any time with your Order ID.",
  ];

  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:px-6 sm:py-14">
      <RememberOrder orderId={order.orderId} />

      <div className="rounded-3xl bg-white p-5 text-center shadow-card ring-1 ring-black/5 sm:p-10">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <BadgeCheck size={36} aria-hidden />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-neutral-900 sm:text-3xl">
          Thank you, {order.customer.name.split(" ")[0]}!
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          {verified
            ? "Your payment is confirmed and your order is being processed."
            : "We've received your payment screenshot. Your order is placed and waiting for verification."}
        </p>

        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <PaymentBadge status={order.paymentStatus} />
          {order.paymentProofUrl && (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-purple-50 px-2.5 py-1 text-xs font-semibold text-brand-purple-700">
              <ImageIcon size={12} aria-hidden /> Proof submitted
            </span>
          )}
          <ShippingBadge status={order.shippingStatus} />
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-3 rounded-2xl bg-brand-cream-100 p-4 text-left text-sm">
          <div>
            <dt className="text-xs text-neutral-500">Order ID</dt>
            <dd className="break-all font-semibold text-neutral-900">{order.orderId}</dd>
          </div>
          <div>
            <dt className="text-xs text-neutral-500">{order.paymentOption === "cod" ? "Paid now (delivery fee)" : "Total paid"}</dt>
            <dd className="font-semibold text-neutral-900">{formatNPR(order.payNow)}</dd>
          </div>
          {order.payOnDelivery > 0 && (
            <div className="col-span-2 border-t border-neutral-200 pt-3">
              <dt className="text-xs text-neutral-500">Pay in cash on delivery</dt>
              <dd className="font-semibold text-neutral-900">{formatNPR(order.payOnDelivery)}</dd>
            </div>
          )}
        </dl>

        {order.paymentProofUrl && (
          <a
            href={order.paymentProofUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex items-center gap-3 rounded-2xl bg-neutral-50 p-2.5 text-left ring-1 ring-neutral-200 hover:bg-neutral-100"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary customer-uploaded blob */}
            <img src={order.paymentProofUrl} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
            <span className="min-w-0 text-sm">
              <span className="block font-semibold text-neutral-900">Payment screenshot received</span>
              <span className="block text-xs text-neutral-500">Tap to view what you sent</span>
            </span>
          </a>
        )}

        <div className="mt-6 text-left">
          <h2 className="font-display text-base font-semibold text-neutral-900">What happens next</h2>
          <ol className="mt-3 space-y-3">
            {nextSteps.map((text, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-neutral-600">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-pink-50 text-xs font-bold text-brand-pink-600">{i + 1}</span>
                {text}
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-6">
          <DownloadInvoiceButton order={order} />
          <p className="mt-2 text-xs text-neutral-400">Saves a PDF receipt of your order to your device.</p>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link
            href={`/track?orderId=${order.orderId}`}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Track this order <ArrowRight size={14} />
          </Link>
          <Link
            href="/shop"
            className="inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold text-neutral-600 hover:text-neutral-900"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    </main>
  );
}
