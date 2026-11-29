"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Copy, Download } from "lucide-react";
import { formatNPR } from "@/lib/currency";
import { PAY_METHODS, PAY_TABS, type PayTab } from "@/lib/paymentMethods";

/**
 * eSewa / Khalti / Prabhu Bank selector with the QR code, account details and copy buttons
 * (account or phone number, and the exact amount). Used on checkout and on the order's payment page.
 */
export default function PaymentQrSelector({
  tab,
  onTabChange,
  amount,
  idPrefix = "pay",
}: {
  tab: PayTab;
  onTabChange: (tab: PayTab) => void;
  /** Exact amount to pay in NPR, or null while it isn't known yet (delivery area not chosen). */
  amount: number | null;
  idPrefix?: string;
}) {
  const [copied, setCopied] = useState<"id" | "amount" | null>(null);
  const method = PAY_METHODS[tab];

  function copy(kind: "id" | "amount", value: string) {
    navigator.clipboard?.writeText(value).then(
      () => {
        setCopied(kind);
        setTimeout(() => setCopied(null), 1500);
      },
      () => {}
    );
  }

  const btn =
    "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-neutral-100 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-200 disabled:opacity-50";

  return (
    <div>
      <div role="tablist" aria-label="Payment method" className="grid grid-cols-3 gap-2">
        {PAY_TABS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`${idPrefix}-panel`}
            onClick={() => {
              onTabChange(key);
              setCopied(null);
            }}
            className={`min-h-11 rounded-full px-2 py-2.5 text-xs font-semibold transition-colors sm:px-3 sm:text-sm ${
              tab === key ? "brand-gradient-bg text-white shadow-soft" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            {PAY_METHODS[key].label}
          </button>
        ))}
      </div>

      <div id={`${idPrefix}-panel`} role="tabpanel" aria-labelledby={`${idPrefix}-tab-${tab}`} className="mt-4 flex flex-col items-center text-center">
        <div className="relative aspect-square w-full max-w-[17rem] overflow-hidden rounded-2xl bg-white ring-1 ring-neutral-200">
          <Image src={method.qr} alt={method.alt} fill sizes="(max-width: 768px) 70vw, 272px" className="object-contain p-3" />
        </div>
        <p className="mt-2 text-xs text-neutral-500">Scan with the {method.label} app. On a phone, save the QR and scan it from your gallery.</p>

        <dl className="mt-4 grid w-full grid-cols-1 gap-3 rounded-2xl bg-neutral-50 p-4 text-left text-sm sm:grid-cols-2">
          {method.details.map((d) => (
            <div key={d.label} className="min-w-0">
              <dt className="text-xs text-neutral-500">{d.label}</dt>
              <dd className="break-words font-semibold text-neutral-900">{d.value}</dd>
            </div>
          ))}
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-xs text-neutral-500">Exact amount to pay</dt>
            <dd className="font-display text-lg font-semibold text-brand-pink-600">{amount == null ? "Choose your delivery area first" : formatNPR(amount)}</dd>
          </div>
        </dl>

        <div className="mt-3 grid w-full gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => copy("id", method.copyValue)} className={btn}>
            {copied === "id" ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
            {copied === "id" ? "Copied" : method.copyButtonLabel}
          </button>
          <button type="button" disabled={amount == null} onClick={() => amount != null && copy("amount", String(amount))} className={btn}>
            {copied === "amount" ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
            {copied === "amount" ? "Copied" : "Copy exact total"}
          </button>
          <a href={method.qr} download={`dollnepal-${tab}-qr.png`} className={`${btn} sm:col-span-2`}>
            <Download size={14} aria-hidden /> Save QR image
          </a>
        </div>
      </div>
    </div>
  );
}
