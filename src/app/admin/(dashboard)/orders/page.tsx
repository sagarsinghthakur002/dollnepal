import OrdersManager from "@/components/admin/OrdersManager";
import { getActiveOrders, getDeliveredOrders } from "@/lib/data/orders";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const [active, delivered] = await Promise.all([getActiveOrders(), getDeliveredOrders()]);
  return (
    <>
      <div className="mb-4 rounded-2xl bg-brand-cream-100 p-4 text-sm text-neutral-700 ring-1 ring-black/5">
        <p className="font-semibold text-neutral-900">New-order workflow</p>
        <ol className="mt-1 list-decimal space-y-0.5 pl-5">
          <li>You get a &quot;New Order Received!&quot; email when a customer pays.</li>
          <li>Open the order below: check the payment screenshot, items, and shipping info.</li>
          <li>Mark payment as Paid, assign a courier and tracking ID, then update the shipping status.</li>
          <li>When you mark an order Delivered it moves to the Delivered tab, keeping this queue short.</li>
        </ol>
      </div>
      <OrdersManager active={active} delivered={delivered} />
    </>
  );
}
