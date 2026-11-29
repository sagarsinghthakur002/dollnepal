"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Ban, Clock3, Loader2, RotateCcw } from "lucide-react";
import { formatNPR } from "@/lib/currency";
import PaymentQrSelector from "@/components/order/PaymentQrSelector";
import { PAY_METHODS, isPayTab, type PayTab } from "@/lib/paymentMethods";
import { ProofUploader, SubmitProgress, useProofSubmit, type Proof } from "@/components/order/proof";
import DownloadInvoiceButton from "@/components/order/DownloadInvoiceButton";
import type { Order, PaymentStatus } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Panels per payment state                                            */
/* ------------------------------------------------------------------ */

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kathmandu" });

function StepHeading({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-2.5 font-display text-base font-semibold text-neutral-900">
      <span className="flex h-6 w-6 items-center justify-center rounded-full brand-gradient-bg text-xs font-bold text-white" aria-hidden>
        {n}
      </span>
      {children}
    </h3>
  );
}

export default function PaymentTabs({
  orderId,
  paymentStatus,
  order,
}: {
  orderId: string;
  paymentStatus: PaymentStatus;
  order: Order;
}) {
  if (paymentStatus === "paid") {
    return (
      <div className="rounded-3xl bg-emerald-50 p-6 text-center ring-1 ring-emerald-200">
        <BadgeCheck size={28} className="mx-auto text-emerald-600" aria-hidden />
        <p className="mt-2 font-display text-lg font-semibold text-emerald-800">Payment confirmed</p>
        <p className="text-sm text-emerald-700">Thank you! Your order is being processed.</p>
        <div className="mt-4"><DownloadInvoiceButton order={order} /></div>
      </div>
    );
  }

  if (paymentStatus === "refunded") {
    return (
      <div className="rounded-3xl bg-white p-6 text-center shadow-card ring-1 ring-black/5">
        <RotateCcw size={26} className="mx-auto text-red-500" aria-hidden />
        <p className="mt-2 font-display text-lg font-semibold text-neutral-900">Payment refunded</p>
        <p className="mt-1 text-sm text-neutral-500">This payment was refunded, so there&apos;s nothing left to pay on this order.</p>
        <Link href="/shop" className="mt-4 inline-flex min-h-11 items-center rounded-full px-5 py-2.5 text-sm font-semibold text-brand-purple-600 hover:bg-brand-purple-50">
          Back to the shop
        </Link>
      </div>
    );
  }

  if (order.shippingStatus === "cancelled") {
    return (
      <div className="rounded-3xl bg-white p-6 text-center shadow-card ring-1 ring-black/5">
        <Ban size={26} className="mx-auto text-red-500" aria-hidden />
        <p className="mt-2 font-display text-lg font-semibold text-neutral-900">This order was cancelled</p>
        <p className="mt-1 text-sm text-neutral-500">No payment is needed. Message us on WhatsApp if this looks wrong.</p>
      </div>
    );
  }

  if (paymentStatus === "pending_verification") return <PendingPanel orderId={orderId} order={order} />;

  return <PayPanel orderId={orderId} order={order} />;
}

/** Screenshot sent, waiting for the shop: show what was sent and let the customer swap it for a better one. */
function PendingPanel({ orderId, order }: { orderId: string; order: Order }) {
  const [replacing, setReplacing] = useState(false);
  const [proof, setProof] = useState<Proof | null>(null);
  const { phase, progress, error, submit } = useProofSubmit(orderId);
  const busy = phase !== "idle";
  const method: PayTab = isPayTab(order.paymentMethod) ? order.paymentMethod : "esewa";

  return (
    <div className="rounded-3xl bg-amber-50 p-5 ring-1 ring-amber-200 sm:p-6">
      <div className="text-center">
        <Clock3 size={28} className="mx-auto text-amber-600" aria-hidden />
        <p className="mt-2 font-display text-lg font-semibold text-amber-900">Verifying your payment</p>
        <p className="mt-1 text-sm text-amber-800">
          We&apos;ve received your screenshot{order.paymentProofUploadedAt ? ` (${fmtDateTime(order.paymentProofUploadedAt)})` : ""}. We&apos;ll check it and message you on WhatsApp shortly.
        </p>
      </div>

      {order.paymentProofUrl && (
        <a href={order.paymentProofUrl} target="_blank" rel="noopener noreferrer" className="mt-4 block rounded-2xl bg-white p-2 ring-1 ring-amber-200" aria-label="Open your payment screenshot in a new tab">
          {/* eslint-disable-next-line @next/next/no-img-element -- arbitrary customer-uploaded blob */}
          <img src={order.paymentProofUrl} alt="Your payment screenshot" className="mx-auto max-h-48 rounded-xl object-contain" />
        </a>
      )}

      <div className="mt-4"><DownloadInvoiceButton order={order} /></div>

      <div className="mt-4 border-t border-amber-200 pt-3 text-center">
        {replacing ? (
          <div className="space-y-3 text-left">
            <ProofUploader onChange={setProof} disabled={busy} />
            <button
              type="button"
              disabled={!proof || busy}
              onClick={() => proof && submit(proof, method, "stay")}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-neutral-900 px-6 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
              Send new screenshot
            </button>
            <SubmitProgress phase={phase} progress={progress} />
            {error && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}
            <button type="button" onClick={() => setReplacing(false)} disabled={busy} className="min-h-11 w-full text-sm font-semibold text-amber-800 hover:underline disabled:opacity-50">
              Keep the current one
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setReplacing(true)} className="min-h-11 rounded-full px-4 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100">
            Sent the wrong screenshot? Replace it
          </button>
        )}
      </div>
    </div>
  );
}

/** Unpaid order: QR codes / account details, then upload + submit the screenshot. */
function PayPanel({ orderId, order }: { orderId: string; order: Order }) {
  const [tab, setTab] = useState<PayTab>("esewa");
  const [proof, setProof] = useState<Proof | null>(null);
  const { phase, progress, error, submit } = useProofSubmit(orderId);
  const busy = phase !== "idle";
  const method = PAY_METHODS[tab];

  return (
    <div className="rounded-3xl bg-white p-4 shadow-card ring-1 ring-black/5 sm:p-6 lg:sticky lg:top-32">
      <h2 className="font-display text-xl font-semibold text-neutral-900">Complete your payment</h2>

      <div className="mt-3 rounded-2xl bg-brand-cream-100 px-4 py-3">
        <p className="flex items-baseline justify-between gap-3 font-semibold text-neutral-900">
          <span className="text-sm">{order.paymentOption === "cod" ? "Pay now (delivery fee)" : "Amount to pay"}</span>
          <span className="font-display text-2xl text-brand-pink-600">{formatNPR(order.payNow)}</span>
        </p>
        {order.paymentOption === "cod" && (
          <p className="mt-1 text-xs text-neutral-500">Pay {formatNPR(order.payOnDelivery)} in cash when your parcel arrives.</p>
        )}
      </div>

      {/* Step 1 — pay */}
      <div className="mt-6">
        <StepHeading n={1}>Send the payment</StepHeading>

        <div className="mt-3">
          <PaymentQrSelector tab={tab} onTabChange={setTab} amount={order.payNow} />
        </div>
      </div>

      {/* Step 2 — screenshot */}
      <div className="mt-7">
        <StepHeading n={2}>Upload your screenshot</StepHeading>
        <p className="mb-3 mt-1 text-xs text-neutral-500">Show the successful payment screen, including the amount and the time.</p>
        <ProofUploader onChange={setProof} disabled={busy} />
      </div>

      {/* Step 3 — submit */}
      <div className="mt-7">
        <StepHeading n={3}>Submit</StepHeading>
        <button
          type="button"
          disabled={!proof || busy}
          onClick={() => proof && submit(proof, tab, "thank-you")}
          className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-neutral-900 px-6 py-3.5 text-sm font-semibold text-white transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
        >
          {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
          {phase === "uploading" ? "Uploading…" : phase === "saving" ? "Confirming…" : error && proof ? "Try again" : "I've paid — submit screenshot"}
        </button>
        <SubmitProgress phase={phase} progress={progress} />
        {error && (
          <p role="alert" className="mt-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
            {error}
          </p>
        )}
        {!proof && !busy && <p className="mt-2 text-center text-xs text-neutral-400">Add your screenshot above to enable this button.</p>}
        {proof && !busy && !error && (
          <p className="mt-2 text-center text-xs text-neutral-500">
            You&apos;re confirming <strong className="text-neutral-700">{formatNPR(order.payNow)}</strong> paid via {method.label}.
          </p>
        )}
      </div>
    </div>
  );
}
