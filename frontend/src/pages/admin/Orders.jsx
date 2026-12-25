import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Search, ChevronRight } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import useApi from "../../hooks/useApi";
import useDebounce from "../../hooks/useDebounce";
import { formatDate, formatPrice } from "../../utils/format";
import { formatTime } from "../../utils/admin";
import { PageHeader, Skeleton } from "../../components/admin/AdminUI";
import OrderDrawer from "../../components/admin/OrderDrawer";
import StatusBadge from "../../components/ui/StatusBadge";
import Pagination from "../../components/ui/Pagination";

const TABS = ["all", "pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];
const NEXT = {
  pending: ["confirmed", "Confirm"],
  confirmed: ["processing", "Process"],
  processing: ["shipped", "Ship"],
  shipped: ["delivered", "Deliver"],
};

export default function AdminOrders() {
  const [params, setParams] = useSearchParams();
  const status = TABS.includes(params.get("status")) ? params.get("status") : "all";
  const page = Number(params.get("page")) || 1;
  const openId = params.get("order");

  const [search, setSearch] = useState("");
  const q = useDebounce(search.trim(), 350);
  const [busyId, setBusyId] = useState(null);

  const list = useApi("/admin/orders", { status: status === "all" ? "" : status, search: q, page, limit: 15 });
  const counts = useApi("/admin/orders/counts");

  const patch = (changes) =>
    setParams((prev) => {
      const n = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(changes)) (v ? n.set(k, v) : n.delete(k));
      return n;
    });

  const refresh = () => {
    list.reload();
    counts.reload();
  };

  const advance = async (e, order, nextStatus) => {
    e.stopPropagation();
    setBusyId(order.id);
    try {
      await api.patch(`/admin/orders/${order.id}/status`, { status: nextStatus });
      toast.success(`${order.order_number} is now ${nextStatus}`);
      refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Update failed"));
    } finally {
      setBusyId(null);
    }
  };

  const orders = list.data?.orders;
  const pagination = list.data?.pagination;

  return (
    <div>
      <PageHeader title="Orders" subtitle="Review, confirm and ship customer orders.">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); patch({ page: "" }); }}
            placeholder="Order number, name or phone"
            className="input !w-72 !pl-9"
          />
        </div>
      </PageHeader>

      {/* Status tabs */}
      <div data-flat className="mb-6 flex gap-1 overflow-x-auto border-b border-sand-light">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => patch({ status: t === "all" ? "" : t, page: "" })}
            className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs uppercase tracking-widest transition ${
              status === t ? "border-charcoal text-charcoal" : "border-transparent text-charcoal/50 hover:text-charcoal"
            }`}
          >
            {t}
            <span className={`min-w-5 rounded-full px-1.5 py-0.5 text-[10px] ${status === t ? "bg-charcoal text-white" : "bg-sand-light"}`}>
              {counts.data?.counts?.[t] ?? 0}
            </span>
          </button>
        ))}
      </div>

      {list.error && (
        <div className="mb-4 flex items-center justify-between border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {list.error} <button onClick={refresh} className="underline underline-offset-4">Retry</button>
        </div>
      )}

      <div className={`overflow-x-auto rounded-2xl bg-white shadow-soft transition-opacity duration-300 ${list.refreshing && !list.loading ? "opacity-60" : ""}`}>
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-charcoal text-xs uppercase tracking-widest text-white">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {!orders &&
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b border-sand-light">
                  <td colSpan={8} className="px-4 py-4"><Skeleton className="h-6 w-full" /></td>
                </tr>
              ))}

            {orders?.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-16 text-center text-charcoal/50">No orders match your filters</td></tr>
            )}

            {orders?.map((o) => (
              <tr
                key={o.id} onClick={() => patch({ order: String(o.id) })}
                className="cursor-pointer border-b border-sand-light transition hover:bg-beige"
              >
                <td className="px-4 py-3">
                  <p className="font-medium">{o.order_number}</p>
                  <p className="text-xs text-charcoal/50">{formatDate(o.created_at)} · {formatTime(o.created_at)}</p>
                </td>
                <td className="px-4 py-3">
                  <p>{o.ship_full_name}</p>
                  <p className="text-xs text-charcoal/50">{o.ship_phone}</p>
                </td>
                <td className="px-4 py-3">{o.ship_city}</td>
                <td className="px-4 py-3">{o.item_count}</td>
                <td className="px-4 py-3 font-medium">{formatPrice(o.total)}</td>
                <td className="px-4 py-3"><StatusBadge status={o.payment_status} /></td>
                <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                <td className="px-4 py-3 text-right">
                  <div className="flex items-center justify-end gap-2">
                    {NEXT[o.status] && (
                      <button
                        disabled={busyId === o.id}
                        onClick={(e) => advance(e, o, NEXT[o.status][0])}
                        className="border border-charcoal px-3 py-1.5 text-[10px] uppercase tracking-widest transition hover:bg-charcoal hover:text-white disabled:opacity-50"
                      >
                        {busyId === o.id ? "..." : NEXT[o.status][1]}
                      </button>
                    )}
                    <ChevronRight size={16} className="text-charcoal/40" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && <Pagination page={pagination.page} pages={pagination.pages} onChange={(p) => patch({ page: String(p) })} />}

      <OrderDrawer id={openId} onClose={() => patch({ order: "" })} onChanged={refresh} />
    </div>
  );
}