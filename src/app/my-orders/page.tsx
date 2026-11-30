import type { Metadata } from "next";
import Link from "next/link";
import RecentOrders from "@/components/track/RecentOrders";

export const metadata: Metadata = {
  title: "My Orders",
  description: "Your recent DollNepal orders on this device: payment status, delivery progress and tracking.",
  // Personal to the visitor's device: nothing here for search engines to index.
  robots: { index: false, follow: true },
};

export default async function MyOrdersPage({ searchParams }: { searchParams: Promise<{ removed?: string }> }) {
  const { removed } = await searchParams;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-6">
        <h1 className="font-display text-3xl font-semibold text-neutral-900">My Orders</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Orders you&apos;ve placed or looked up on this device, with live payment and delivery status. Nothing is stored in an account.
        </p>
      </header>

      <RecentOrders showEmpty removedNotice={removed === "1"} />

      <p className="mt-8 text-center text-sm text-neutral-500">
        Ordered on another device?{" "}
        <Link href="/track" className="font-semibold text-brand-purple-600 hover:underline">
          Track it with your Order ID
        </Link>
      </p>
    </main>
  );
}
