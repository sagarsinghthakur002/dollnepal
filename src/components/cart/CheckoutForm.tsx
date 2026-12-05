"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown, Home, Info, Loader2, MapPin, Search, ShoppingBag, Store } from "lucide-react";
import { cartItemKey, useCart } from "@/components/cart/CartContext";
import { createOrderAction, type DeliverySelection } from "@/lib/actions/orders";
import { formatNPR } from "@/lib/currency";
import {
  BASE_WEIGHT_KG,
  DELIVERY_REGIONS,
  calculateShippingFee,
  ncmDeliveryFee,
  splitPayment,
  titleCase,
  totalWeightKg,
  type DeliveryRegion,
} from "@/lib/shipping";
import PaymentQrSelector from "@/components/order/PaymentQrSelector";
import { ProofUploader, SubmitProgress, uploadAndSubmitProof, type Proof, type ProofPhase } from "@/components/order/proof";
import type { PayTab } from "@/lib/paymentMethods";
import type { DeliveryMethod, PaymentOption } from "@/lib/types";

interface Branch {
  name: string;
  district: string;
}
interface Rates {
  home: number | null;
  branch: number | null;
}

const branchLabel = (b: Branch) =>
  b.district && b.district.toLowerCase() !== b.name.toLowerCase() ? `${titleCase(b.name)}, ${titleCase(b.district)}` : titleCase(b.name);

const inputClass =
  "min-h-12 w-full min-w-0 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-base placeholder:text-neutral-400 focus:border-brand-pink-400 focus:outline-none focus:ring-2 focus:ring-brand-pink-100";
const labelClass = "mb-1.5 block text-sm font-semibold text-neutral-700";
const hintClass = "mt-1.5 text-[0.8125rem] leading-snug text-neutral-500";

function optionClass(active: boolean, disabled = false) {
  return `block min-h-16 w-full min-w-0 rounded-2xl border-2 p-4 text-left transition-colors ${
    active ? "border-brand-pink-500 bg-brand-pink-50" : "border-neutral-200 bg-white hover:border-neutral-300"
  } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`;
}

function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="min-w-0 rounded-3xl bg-white p-4 shadow-card ring-1 ring-black/5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full brand-gradient-bg text-sm font-bold text-white" aria-hidden>
          {n}
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold leading-tight text-neutral-900">{title}</h2>
          {hint && <p className="text-[0.8125rem] text-neutral-500">{hint}</p>}
        </div>
      </div>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

export default function CheckoutForm() {
  const router = useRouter();
  const { items, subtotal, clear } = useCart();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [senderWhatsapp, setSenderWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [paymentOption, setPaymentOption] = useState<PaymentOption>("full");
  const [payTab, setPayTab] = useState<PayTab>("esewa");
  const [proof, setProof] = useState<Proof | null>(null);
  const [phase, setPhase] = useState<ProofPhase>("idle");
  const [progress, setProgress] = useState(0);
  // Set once the order exists, so a failed screenshot upload can be retried without creating a second order.
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);

  // --- NCM delivery areas + live prices (falls back to Inside/Outside Valley if NCM isn't reachable) ---
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchesState, setBranchesState] = useState<"loading" | "ready" | "unavailable">("loading");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Branch | null>(null);
  const [rates, setRates] = useState<Rates | null>(null);
  const [rateLoading, setRateLoading] = useState(false);
  const [rateError, setRateError] = useState(false);
  const [method, setMethod] = useState<DeliveryMethod>("home");
  const [region, setRegion] = useState<DeliveryRegion>("inside_valley");
  const boxRef = useRef<HTMLDivElement>(null);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ncm/branches")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { branches: Branch[] }) => {
        if (cancelled) return;
        if (d.branches?.length) {
          setBranches(d.branches);
          setBranchesState("ready");
        } else {
          setBranchesState("unavailable");
        }
      })
      .catch(() => !cancelled && setBranchesState("unavailable"));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? branches.filter((b) => b.name.toLowerCase().includes(q) || b.district.toLowerCase().includes(q)) : branches;
    return list.slice(0, 40);
  }, [branches, query]);

  function chooseBranch(b: Branch) {
    setSelected(b);
    setQuery(branchLabel(b));
    setOpen(false);
    setRates(null);
    setRateError(false);
    setRateLoading(true);
    fetch(`/api/ncm/rate?destination=${encodeURIComponent(b.name)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: Rates) => {
        setRates({ home: d.home, branch: d.branch });
        setMethod(d.home != null ? "home" : "branch");
      })
      .catch(() => setRateError(true))
      .finally(() => setRateLoading(false));
  }

  const ncmMode = branchesState === "ready";
  const totalWeight = useMemo(() => totalWeightKg(items), [items]);

  // The delivery fee, or null while it can't be known yet (no area chosen / prices loading).
  const deliveryCharge: number | null = useMemo(() => {
    if (!ncmMode) return calculateShippingFee(region, totalWeight);
    const rate = rates ? (method === "home" ? rates.home : rates.branch) : null;
    return rate == null ? null : ncmDeliveryFee(rate, totalWeight);
  }, [ncmMode, region, totalWeight, rates, method]);

  const grandTotal = subtotal + (deliveryCharge ?? 0);
  const { payNow, payOnDelivery } = splitPayment(paymentOption, subtotal, deliveryCharge ?? 0);
  const isBranchPickup = ncmMode && method === "branch";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (ncmMode && (!selected || deliveryCharge == null)) {
      setError("Please choose your delivery area to see the delivery price.");
      return;
    }

    const delivery: DeliverySelection = ncmMode
      ? { mode: "ncm", destination: selected!.name, method }
      : { mode: "region", region };

    if (!proof) {
      setError("Please upload your payment screenshot before placing the order.");
      document.getElementById("co-proof")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSubmitting(true);
    try {
      let orderId = createdOrderId;
      if (!orderId) {
        const result = await createOrderAction(items, { name, phone, location: address, senderWhatsapp: senderWhatsapp.trim() || undefined }, delivery, paymentOption);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        orderId = result.orderId;
        setCreatedOrderId(orderId);
      }

      const sent = await uploadAndSubmitProof(orderId, proof, payTab, (p, pct) => {
        setPhase(p);
        setProgress(pct);
      });
      if (!sent.ok) {
        setPhase("idle");
        setError(`Your order ${orderId} is placed, but the screenshot didn't go through: ${sent.error} Tap Place order to try again.`);
        return;
      }
      clear();
      router.push(`/order/${orderId}/thank-you`);
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-3xl bg-white px-6 py-16 text-center shadow-card ring-1 ring-black/5">
        <p className="font-display text-lg font-semibold text-neutral-800">Your cart is empty</p>
        <Link href="/shop" className="mt-4 inline-block text-sm font-semibold text-brand-purple-600 hover:underline">
          Go find something cute →
        </Link>
      </div>
    );
  }

  const cities = selected ? titleCase(selected.name) : "";
  const methodCards: { key: DeliveryMethod; title: string; rate: number | null | undefined; sub: string; Icon: typeof Home }[] = [
    { key: "home", title: "Home delivery", rate: rates?.home, sub: selected ? `Rider brings it to your address in ${cities}` : "Rider brings it to your address", Icon: Home },
    {
      key: "branch",
      title: "Branch pickup",
      rate: rates?.branch,
      sub: selected
        ? rates?.home != null && rates?.branch != null && rates.home > rates.branch
          ? `Collect from NCM ${cities}, save ${formatNPR(rates.home - rates.branch)}`
          : `Collect from NCM ${cities}`
        : "Collect from the NCM branch",
      Icon: Store,
    },
  ];

  // Order lines + totals: shown in a collapsible panel on phones and in the sticky sidebar on desktop.
  const summaryContent = (
    <>
      <h2 className="hidden font-display text-xl font-semibold text-neutral-900 lg:block">Your order</h2>
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={cartItemKey(item)} className="flex items-center gap-3">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-brand-cream-200">
                <Image src={item.image} alt={item.name} fill sizes="48px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 break-words text-sm font-medium text-neutral-800">{item.name}{item.color ? ` — ${item.color}` : ""}</p>
                <p className="text-xs text-neutral-500">Qty {item.qty}</p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-neutral-900">{formatNPR(item.price * item.qty)}</p>
            </li>
          ))}
        </ul>

        <div className="mt-4 space-y-2 border-t border-neutral-100 pt-4 text-sm text-neutral-600">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="font-semibold text-neutral-900">{formatNPR(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>
              Delivery
              <span className="block text-xs text-neutral-400">
                {totalWeight} kg{ncmMode && selected ? ` · ${titleCase(selected.name)} · ${method === "home" ? "Home" : "Branch pickup"}` : !ncmMode ? ` · ${DELIVERY_REGIONS.find((r) => r.value === region)?.label}` : ""}
              </span>
            </span>
            <span className="font-semibold text-neutral-900">{deliveryCharge == null ? "Choose area" : formatNPR(deliveryCharge)}</span>
          </div>
        </div>

        <div className="mt-3 flex justify-between border-t border-neutral-100 pt-4 text-base font-bold text-neutral-900">
          <span>Total</span>
          <span>{deliveryCharge == null ? "—" : formatNPR(grandTotal)}</span>
        </div>

        {deliveryCharge != null && (
          <div className="mt-3 space-y-1.5 rounded-2xl bg-brand-cream-100 p-3 text-sm">
            <div className="flex justify-between font-semibold text-brand-pink-600">
              <span>Pay now</span>
              <span>{formatNPR(payNow)}</span>
            </div>
            {payOnDelivery > 0 && (
              <div className="flex justify-between text-neutral-600">
                <span>Pay on delivery</span>
                <span>{formatNPR(payOnDelivery)}</span>
              </div>
            )}
          </div>
        )}
    </>
  );

  const totalLabel = deliveryCharge == null ? "Choose area" : formatNPR(grandTotal);

  return (
    <div className="grid gap-4 pb-32 lg:grid-cols-3 lg:gap-8 lg:pb-0">
      {/* Phones: order summary on top, collapsed. */}
      <details className="group rounded-2xl bg-white shadow-card ring-1 ring-black/5 lg:hidden">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2 text-sm font-semibold text-brand-pink-600">
            <ShoppingBag size={16} aria-hidden /> Order summary ({items.reduce((n, i) => n + i.qty, 0)})
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden />
          </span>
          <span className="font-display text-base font-semibold text-neutral-900">{totalLabel}</span>
        </summary>
        <div className="border-t border-neutral-100 px-4 pb-4 pt-4">{summaryContent}</div>
      </details>

      <form id="checkout-form" onSubmit={handleSubmit} className="min-w-0 space-y-4 sm:space-y-5 lg:col-span-2">
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-600">{error}</p>}

        <Section n={1} title="Your details" hint="So the courier can reach you">
          <div>
            <label htmlFor="co-name" className={labelClass}>Full name</label>
            <input id="co-name" type="text" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" className={inputClass} />
          </div>
          <div>
            <label htmlFor="co-phone" className={labelClass}>Phone number</label>
            <input id="co-phone" type="tel" required inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98XXXXXXXX" className={inputClass} />
            <p className={hintClass}>The courier calls this number to arrange delivery.</p>
          </div>
          <div>
            <label htmlFor="co-sender" className={labelClass}>
              Sender&apos;s WhatsApp number <span className="font-normal text-neutral-400">(optional)</span>
            </label>
            <input
              id="co-sender"
              type="tel"
              inputMode="tel"
              autoComplete="off"
              value={senderWhatsapp}
              onChange={(e) => setSenderWhatsapp(e.target.value)}
              placeholder="98XXXXXXXX or +country code"
              className={inputClass}
            />
            <p className={hintClass}>Sending this as a gift for someone else? Add your WhatsApp number so we can send you updates.</p>
          </div>
        </Section>

        <Section n={2} title="Delivery" hint="Choose your area to see the delivery price">
          {ncmMode || branchesState === "loading" ? (
            <>
              <div ref={boxRef} className="relative">
                <label htmlFor="co-area" className={labelClass}>Delivery location</label>
                <div className="relative">
                  <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="co-area"
                    type="text"
                    role="combobox"
                    aria-expanded={open}
                    aria-controls="co-area-list"
                    autoComplete="off"
                    value={query}
                    disabled={branchesState === "loading"}
                    onFocus={() => setOpen(true)}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setOpen(true);
                    }}
                    placeholder={branchesState === "loading" ? "Loading delivery areas…" : "Type your district or city, e.g. Pokhara"}
                    className={`${inputClass} pl-10 disabled:bg-neutral-50`}
                  />
                </div>
                {open && branches.length > 0 && (
                  <ul id="co-area-list" role="listbox" className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-neutral-200 bg-white py-1 shadow-lg">
                    {matches.length === 0 && <li className="px-4 py-2.5 text-sm text-neutral-500">No area matches “{query}”.</li>}
                    {matches.map((b) => (
                      <li key={b.name} role="option" aria-selected={selected?.name === b.name}>
                        <button
                          type="button"
                          onClick={() => chooseBranch(b)}
                          className="flex min-h-11 w-full items-center gap-2 px-4 py-2 text-left text-sm text-neutral-700 hover:bg-brand-pink-50"
                        >
                          <MapPin size={14} className="shrink-0 text-neutral-400" />
                          {branchLabel(b)}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <p className={hintClass}>Type your district or city and pick from the list.</p>
              </div>

              {rateError && <p className="text-xs text-red-600">Couldn&apos;t fetch delivery prices right now. Please pick the area again.</p>}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-live="polite">
                {methodCards.map(({ key, title, rate, sub, Icon }) => {
                  const unavailable = !!rates && rate == null;
                  const disabled = !rates || unavailable;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={disabled}
                      aria-pressed={method === key && !unavailable}
                      onClick={() => setMethod(key)}
                      className={optionClass(method === key && !unavailable, disabled)}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 font-semibold text-neutral-900">
                          <Icon size={16} /> {title}
                        </span>
                        <span className="font-bold text-neutral-900">
                          {rateLoading ? (
                            <Loader2 size={16} className="animate-spin text-neutral-400" />
                          ) : rate != null ? (
                            formatNPR(ncmDeliveryFee(rate, totalWeight))
                          ) : (
                            "—"
                          )}
                        </span>
                      </span>
                      <span className="mt-1.5 block text-xs text-neutral-500">{unavailable ? "Not available for this area" : sub}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label htmlFor="co-address" className={labelClass}>
                  {isBranchPickup ? "Note for the branch (optional)" : "House, street and nearby landmark"}
                </label>
                <textarea
                  id="co-address"
                  required={!isBranchPickup}
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={isBranchPickup ? "e.g. I'll collect on Saturday" : "e.g. Ward 4, near Sajha bus stop, white house with blue gate"}
                  className={inputClass}
                />
              </div>
            </>
          ) : (
            <>
              {/* Fallback when live NCM prices aren't available: the fixed Inside / Outside Valley rates. */}
              <div>
                <label htmlFor="co-address" className={labelClass}>Delivery address / location</label>
                <textarea
                  id="co-address"
                  required
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House no., street, ward, city"
                  className={inputClass}
                />
              </div>
              <fieldset>
                <legend className={labelClass}>Delivery region</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {DELIVERY_REGIONS.map((r) => (
                    <button key={r.value} type="button" aria-pressed={region === r.value} onClick={() => setRegion(r.value)} className={optionClass(region === r.value)}>
                      <span className="block font-semibold text-neutral-900">{r.label}</span>
                      <span className="block text-xs text-neutral-500">from {formatNPR(r.baseRate)}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            </>
          )}

          <p className="flex items-start gap-1.5 text-xs leading-relaxed text-neutral-500">
            <Info size={14} className="mt-0.5 shrink-0 text-neutral-400" aria-hidden />
            <span>
              Parcel weight: {totalWeight} kg. Note: Base delivery rate applies for total order weight up to {BASE_WEIGHT_KG} kg. An additional base rate charge is added for every extra 1 kg over {BASE_WEIGHT_KG} kg.
            </span>
          </p>
        </Section>

        <Section n={3} title="Payment" hint="Pay by QR, then add your screenshot">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button type="button" aria-pressed={paymentOption === "cod"} onClick={() => setPaymentOption("cod")} className={optionClass(paymentOption === "cod")}>
              <span className="block font-semibold text-neutral-900">Cash on delivery</span>
              <span className="mt-1 block text-xs text-neutral-500">Pay the delivery fee now, the rest in cash</span>
            </button>
            <button type="button" aria-pressed={paymentOption === "full"} onClick={() => setPaymentOption("full")} className={optionClass(paymentOption === "full")}>
              <span className="block font-semibold text-neutral-900">Pay in full now</span>
              <span className="mt-1 block text-xs text-neutral-500">eSewa, Khalti or bank transfer</span>
            </button>
          </div>
          <p className="rounded-xl bg-brand-cream-100 px-4 py-3 text-xs leading-relaxed text-neutral-600">
            {paymentOption === "cod"
              ? "After you place the order you'll pay only the delivery fee online (eSewa, Khalti or bank QR) and upload the screenshot. You pay the product price in cash when the parcel arrives."
              : "After you place the order you'll pay the full amount online (eSewa, Khalti or bank QR) and upload the screenshot."}
          </p>

          <div className="rounded-2xl border border-neutral-200 p-4">
            <p className="mb-3 text-sm font-semibold text-neutral-800">Pay by QR — you can pay as soon as you place the order</p>
            <PaymentQrSelector tab={payTab} onTabChange={setPayTab} amount={deliveryCharge == null ? null : payNow} idPrefix="co-pay" />
          </div>

          <div id="co-proof" className="rounded-2xl border border-neutral-200 p-4">
            <p className="text-sm font-semibold text-neutral-800">Upload your payment screenshot</p>
            <p className="mb-3 mt-1 text-xs text-neutral-500">
              Pay using the QR above, then add a screenshot of the successful payment (showing the amount). Your order is confirmed once you place it with the screenshot.
            </p>
            <ProofUploader onChange={setProof} disabled={submitting} />
            <SubmitProgress phase={phase} progress={progress} />
          </div>
        </Section>
      </form>

      <aside className="hidden h-fit min-w-0 rounded-3xl bg-white p-6 shadow-card ring-1 ring-black/5 lg:sticky lg:top-32 lg:block">
        {summaryContent}

        <button
          type="submit"
          form="checkout-form"
          disabled={submitting || (ncmMode && deliveryCharge == null)}
          className="mt-4 hidden min-h-12 w-full rounded-full brand-gradient-bg px-6 py-3.5 text-sm font-semibold text-white shadow-soft transition-transform hover:scale-[1.02] disabled:opacity-60 lg:block"
        >
          {phase === "uploading" ? `Uploading… ${progress}%` : phase === "saving" ? "Confirming…" : submitting ? "Placing order…" : "Place order"}
        </button>
        <p className="mt-3 text-center text-xs text-neutral-500">Your payment screenshot is needed to place the order.</p>
      </aside>

      {/* Phones: total + Place order stay visible while filling in the form. */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-neutral-200 bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <div className="min-w-0">
          <p className="text-xs text-neutral-500">{deliveryCharge == null ? "Total" : paymentOption === "cod" ? "Pay now" : "Total"}</p>
          <p className="font-display text-lg font-semibold text-neutral-900">
            {deliveryCharge == null ? "Choose area" : formatNPR(paymentOption === "cod" ? payNow : grandTotal)}
          </p>
        </div>
        <button
          type="submit"
          form="checkout-form"
          disabled={submitting || (ncmMode && deliveryCharge == null)}
          className="ml-auto inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full brand-gradient-bg px-7 py-3 text-base font-semibold text-white shadow-soft disabled:opacity-60"
        >
          {submitting && <Loader2 size={16} className="animate-spin" aria-hidden />}
          {phase === "uploading" ? `Uploading ${progress}%` : phase === "saving" ? "Confirming…" : submitting ? "Placing…" : "Place order"}
        </button>
      </div>
    </div>
  );
}
