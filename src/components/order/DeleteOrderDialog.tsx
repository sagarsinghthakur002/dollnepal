"use client";

import { useState } from "react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { deleteMyOrderAction } from "@/lib/actions/orders";
import { forgetOrder } from "@/lib/recentOrders";

/**
 * Customer-side "delete order". Two cases:
 *  - the order is still untouched (unpaid, no courier): really delete it on the server, after the customer
 *    re-enters the phone number from checkout (there are no accounts, so that's the proof it's their order);
 *  - otherwise: only clear it from this device's recent-orders list; the order itself carries on.
 */
export default function DeleteOrderDialog({
  orderId,
  deletableOnServer,
  open,
  onClose,
  onDone,
}: {
  orderId: string;
  deletableOnServer: boolean;
  open: boolean;
  onClose: () => void;
  onDone: (result: "deleted" | "removed") => void;
}) {
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setPhone("");
    setError(null);
    onClose();
  }

  async function confirm() {
    setError(null);
    if (!deletableOnServer) {
      forgetOrder(orderId);
      setPhone("");
      onDone("removed");
      return;
    }
    setBusy(true);
    try {
      const result = await deleteMyOrderAction(orderId, phone);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      forgetOrder(orderId);
      setPhone("");
      onDone("deleted");
    } catch {
      setError("Couldn't reach the shop. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!deletableOnServer) {
    return (
      <ConfirmDialog
        open={open}
        tone="default"
        title="Remove from this device?"
        description={
          <>
            Order <strong className="text-neutral-900">{orderId}</strong> stays active — this only clears it from the list on
            this device. To cancel the order itself, message us on WhatsApp.
          </>
        }
        confirmLabel="Remove from list"
        onConfirm={confirm}
        onClose={close}
      />
    );
  }

  return (
    <ConfirmDialog
      open={open}
      title="Delete this order?"
      description={
        <>
          Order <strong className="text-neutral-900">{orderId}</strong> will be cancelled and deleted for good. You haven&apos;t
          paid for it, so nothing is lost.
        </>
      }
      confirmLabel="Delete order"
      busy={busy}
      error={error}
      confirmDisabled={phone.replace(/\D/g, "").length < 7}
      onConfirm={confirm}
      onClose={close}
    >
      <label htmlFor={`del-phone-${orderId}`} className="mb-1 block text-xs font-semibold text-neutral-600">
        Phone number you used at checkout
      </label>
      <input
        id={`del-phone-${orderId}`}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && phone.replace(/\D/g, "").length >= 7 && !busy) {
            e.preventDefault();
            void confirm();
          }
        }}
        placeholder="98XXXXXXXX"
        className="w-full rounded-xl border border-neutral-200 px-4 py-3 text-base focus:border-brand-pink-400 focus:outline-none sm:text-sm"
      />
    </ConfirmDialog>
  );
}
