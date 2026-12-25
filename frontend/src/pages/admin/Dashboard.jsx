import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Wallet, ShoppingBag, Receipt, Package, RefreshCw, AlertTriangle,
  Users, Clock, Sparkles, Ruler, ArrowRight, CheckCircle2,
} from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import useApi from "../../hooks/useApi";
import { useAuthStore } from "../../store/authStore";
import { presetRange } from "../../utils/admin";
import { formatDate, formatPrice } from "../../utils/format";
import { PageHeader, Card, Skeleton } from "../../components/admin/AdminUI";
import KpiCard, { CountUp } from "../../components/admin/KpiCard";
import RangePicker from "../../components/admin/RangePicker";
import StatusBadge from "../../components/ui/StatusBadge";
import { SalesChart, StatusDonut, CategoryBars, TopProductsList } from "../../components/admin/AdminCharts";

function MiniStat({ icon: Icon, label, value, loading, to }) {
  const body = (
    <div className="flex items-center gap-4 rounded-2xl bg-white p-4 shadow-soft transition hover:shadow-md">
      <span className="flex h-11 w-11 items-center justify-center bg-beige text-sand-dark"><Icon size={20} /></span>
      <div>
        <p className="text-xs uppercase tracking-widest text-charcoal/60">{label}</p>
        {loading ? <Skeleton className="mt-2 h-6 w-12" /> : <p className="font-display text-2xl"><CountUp value={value} /></p>}
      </div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

function RestockRow({ item, onDone }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (value === "" || Number(value) < 0) return toast.error("Enter the new stock quantity");
    setBusy(true);
    try {
      await api.patch(`/admin/variants/${item.id}/stock`, { stock: Number(value) });
      toast.success(`${item.name} (${item.size}) restocked`);
      setValue("");
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update stock"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <Link to={`/admin/products/${item.product_id}`} className="block truncate text-sm font-medium hover:text-sand-dark">
          {item.name}
        </Link>
        <p className="text-xs text-charcoal/60">
          {item.size} · {item.color} ·{" "}
          <span className={item.stock === 0 ? "text-red-700" : "text-amber-700"}>
            {item.stock === 0 ? "Out of stock" : `${item.stock} left`}
          </span>
        </p>
      </div>
      <input
        type="number" min="0" value={value} placeholder="New qty"
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && save()}
        className="input !w-24 !px-3 !py-2"
      />
      <button
        onClick={save} disabled={busy}
        className="border border-charcoal px-3 py-2 text-[10px] uppercase tracking-widest transition hover:bg-charcoal hover:text-white disabled:opacity-50"
      >
        {busy ? "..." : "Save"}
      </button>
    </li>
  );
}

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);
  const [range, setRange] = useState(() => presetRange(30));
  const [metric, setMetric] = useState("revenue");
  const { data: d, loading, refreshing, error, reload } = useApi("/admin/analytics", range);

  const k = d?.kpis;
  const p = d?.previous;

  return (
    <div className={`transition-opacity duration-300 ${refreshing && !loading ? "opacity-70" : ""}`}>
      <PageHeader title="Dashboard" subtitle={`Welcome back, ${user?.full_name?.split(" ")[0]}. Here's how Funoon is doing.`}>
        <RangePicker value={range} onChange={setRange} />
        <button onClick={reload} aria-label="Refresh" className="border border-sand-light bg-white p-2.5 hover:bg-sand-light">
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
        </button>
      </PageHeader>

      {error && (
        <div className="mb-6 flex items-center justify-between gap-4 border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <span>{error}</span>
          <button onClick={reload} className="underline underline-offset-4">Retry</button>
        </div>
      )}

      {d?.pending_orders > 0 && (
        <Link
          to="/admin/orders?status=pending"
          className="mb-6 flex items-center justify-between bg-charcoal p-4 text-sm text-white transition hover:bg-charcoal/90"
        >
          <span className="flex items-center gap-3">
            <Clock size={18} className="text-sand" />
            {d.pending_orders} order{d.pending_orders === 1 ? "" : "s"} waiting for confirmation
          </span>
          <ArrowRight size={16} className="text-sand" />
        </Link>
      )}

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Revenue" icon={Wallet} loading={!d} value={k?.revenue} previous={p?.revenue} format={(n) => formatPrice(Math.round(n))} />
        <KpiCard label="Orders" icon={ShoppingBag} loading={!d} value={k?.orders} previous={p?.orders} />
        <KpiCard label="Avg. order value" icon={Receipt} loading={!d} value={k?.aov} previous={p?.aov} format={(n) => formatPrice(Math.round(n))} />
        <KpiCard label="Units sold" icon={Package} loading={!d} value={k?.units} previous={p?.units} />
      </div>

      {/* Sales + status */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card
          title="Sales overview"
          subtitle={d ? `${d.range.from} to ${d.range.to}` : " "}
          action={
            <div data-flat className="inline-flex border border-sand-light text-xs">
              {["revenue", "orders"].map((m) => (
                <button key={m} onClick={() => setMetric(m)}
                  className={`px-3 py-1.5 capitalize transition ${metric === m ? "bg-charcoal text-white" : "hover:bg-sand-light"}`}>
                  {m}
                </button>
              ))}
            </div>
          }
        >
          <div className="h-72">
            {d ? <SalesChart data={d.series} metric={metric} group={d.range.group} /> : <Skeleton className="h-full w-full" />}
          </div>
        </Card>

        <Card title="Order status" subtitle="Orders placed in this period">
          {d ? <StatusDonut data={d.statuses} /> : <Skeleton className="h-64 w-full" />}
        </Card>
      </div>

      {/* Top products + categories */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Top products" subtitle="By revenue">
          {d ? <TopProductsList items={d.top_products} /> : <Skeleton className="h-64 w-full" />}
        </Card>
        <Card title="Sales by category" subtitle="By revenue">
          {d ? <CategoryBars data={d.categories} /> : <Skeleton className="h-64 w-full" />}
        </Card>
      </div>

      {/* Stock + recent orders */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card
          title="Low stock"
          subtitle={d ? `${d.low_stock.total} variant${d.low_stock.total === 1 ? "" : "s"} with 5 or fewer left` : " "}
          action={<AlertTriangle size={18} className="text-amber-700" />}
        >
          {!d ? (
            <Skeleton className="h-48 w-full" />
          ) : d.low_stock.items.length === 0 ? (
            <p className="flex items-center justify-center gap-2 py-12 text-sm text-charcoal/60">
              <CheckCircle2 size={18} className="text-green-700" /> Everything is well stocked
            </p>
          ) : (
            <ul className="divide-y divide-sand-light">
              {d.low_stock.items.map((item) => <RestockRow key={item.id} item={item} onDone={reload} />)}
            </ul>
          )}
        </Card>

        <Card
          title="Recent orders"
          action={<Link to="/admin/orders" className="flex items-center gap-1 text-xs uppercase tracking-widest hover:text-sand-dark">View all <ArrowRight size={14} /></Link>}
        >
          {!d ? (
            <Skeleton className="h-48 w-full" />
          ) : d.recent_orders.length === 0 ? (
            <p className="py-12 text-center text-sm text-charcoal/50">No orders yet</p>
          ) : (
            <ul className="divide-y divide-sand-light">
              {d.recent_orders.map((o) => (
                <li key={o.id}>
                  <Link to={`/admin/orders?order=${o.id}`} className="flex items-center gap-3 py-3 transition hover:bg-beige">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{o.order_number}</p>
                      <p className="truncate text-xs text-charcoal/60">{o.ship_full_name} · {formatDate(o.created_at)}</p>
                    </div>
                    <StatusBadge status={o.status} />
                    <p className="w-24 text-right text-sm">{formatPrice(o.total)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Customers + AI */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat icon={Users} label="New customers" value={k?.customers} loading={!d} />
        <MiniStat icon={Clock} label="Pending orders" value={d?.pending_orders} loading={!d} to="/admin/orders?status=pending" />
        <MiniStat icon={Sparkles} label="Try-ons created" value={d?.ai.tryons_done} loading={!d} />
        <MiniStat icon={Ruler} label="Size advisor chats" value={d?.ai.size_chats} loading={!d} />
      </div>
    </div>
  );
}