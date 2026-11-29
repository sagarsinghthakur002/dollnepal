"use client";

import { useEffect } from "react";
import { rememberOrder } from "@/lib/recentOrders";

/** Invisible: saves this order to the device's "recent orders" list so it shows up on the Track page. */
export default function RememberOrder({ orderId }: { orderId: string }) {
  useEffect(() => {
    rememberOrder(orderId);
  }, [orderId]);
  return null;
}
