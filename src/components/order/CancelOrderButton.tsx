"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import DeleteOrderDialog from "@/components/order/DeleteOrderDialog";

/** Shown on the order page while an order is still unpaid: lets the customer delete it (after confirming). */
export default function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-neutral-500 hover:bg-red-50 hover:text-red-600"
      >
        <Trash2 size={15} aria-hidden /> Delete this order
      </button>
      <DeleteOrderDialog
        orderId={orderId}
        deletableOnServer
        open={open}
        onClose={() => setOpen(false)}
        onDone={() => router.replace("/my-orders?removed=1")}
      />
    </>
  );
}
