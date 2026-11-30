"use client";

import { useSyncExternalStore } from "react";
import { RECENT_ORDERS_KEY } from "@/lib/constants";

/**
 * Customers don't have accounts, so "order history" is the list of order IDs this device has placed or opened.
 * It lives in localStorage only; clearing it never touches the orders themselves.
 */
const MAX = 10;
const CHANGE_EVENT = "dollnepal:recent-orders";
const ID_RE = /^[A-Za-z0-9_-]{4,64}$/;

export function readRecentOrders(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_ORDERS_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === "string" && ID_RE.test(id)).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function write(ids: string[]) {
  try {
    localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(ids.slice(0, MAX)));
    window.dispatchEvent(new Event(CHANGE_EVENT)); // same-tab listeners (the header badge)
  } catch {
    // storage unavailable (private browsing…): history just won't persist
  }
}

/** Puts the order at the top of the list. */
export function rememberOrder(orderId: string) {
  if (!ID_RE.test(orderId)) return;
  write([orderId, ...readRecentOrders().filter((id) => id !== orderId)]);
}

export function forgetOrder(orderId: string) {
  write(readRecentOrders().filter((id) => id !== orderId));
}

export function forgetOrders(orderIds: string[]) {
  const drop = new Set(orderIds);
  write(readRecentOrders().filter((id) => !drop.has(id)));
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback); // other tabs
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** How many orders this device remembers (0 on the server / before hydration). Updates live. */
export function useRecentOrderCount(): number {
  return useSyncExternalStore(subscribe, () => readRecentOrders().length, () => 0);
}
