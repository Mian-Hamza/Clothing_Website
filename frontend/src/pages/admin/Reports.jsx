import { useState } from "react";
import toast from "react-hot-toast";
import { Wallet, ShoppingBag, Receipt, Package, Download } from "lucide-react";
import api from "../../services/api";
import useApi from "../../hooks/useApi";
import { presetRange, shortDate, monthLabel } from "../../utils/admin";
import { formatPrice } from "../../utils/format";
import { PageHeader, Card, Skeleton } from "../../components/admin/AdminUI";
import KpiCard from "../../components/admin/KpiCard";
import RangePicker from "../../components/admin/RangePicker";
import { SalesChart, CategoryBars } from "../../components/admin/AdminCharts";

const money = (n) => formatPrice(Math.round(n));

export default function Reports() {
  const [range, setRange] = useState(() => presetRange(30));
  const [group, setGroup] = useState("");
  const [metric, setMetric] = useState("revenue");
  const [exporting, setExporting] = useState("");

  const { data: d, loading, refreshing, error } = useApi("/admin/analytics", { ...range, group, top: 20 });
  const k = d?.kpis;
  const p = d?.previous;

  const download = async (type) => {
    setExporting(type);
    try {
      const res = await api.get("/admin/reports/export", { params: { type, ...range }, responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `funoon-${type}-${range.from}_to_${range.to}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Could not export the report");
    } finally {
      setExporting("");
    }
  };

  const label = (date) => (d?.range.group === "month" ? monthLabel(date) : d?.range.group === "week" ? `Week of ${shortDate(date)}` : shortDate(date));

  return (
    <div className={`transition-opacity duration-300 ${refreshing && !loading ? "opacity-70" : ""}`}>
      <PageHeader title="Reports" subtitle="Analyse sales for any period and export the data.">
        <RangePicker value={range} onChange={setRange} custom />
        <select value={group} onChange={(e) => setGroup(e.target.value)} className="input !w-36 !py-2">
          <option value="">Auto group</option>
          <option value="day">By day</option>
          <option value="week">By week</option>
          <option value="month">By month</option>
        </select>
        {["orders", "products"].map((t) => (
          <button
            key={t} onClick={() => download(t)} disabled={Boolean(exporting)}
            className="flex items-center gap-2 border border-charcoal px-4 py-2.5 text-xs uppercase tracking-widest transition hover:bg-charcoal hover:text-white disabled:opacity-50"
          >
            <Download size={14} /> {exporting === t ? "Exporting..." : `${t} CSV`}
          </button>
        ))}
      </PageHeader>

      {error && <p className="mb-6 bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Revenue" icon={Wallet} loading={!d} value={k?.revenue} previous={p?.revenue} format={money} />
        <KpiCard label="Orders" icon={ShoppingBag} loading={!d} value={k?.orders} previous={p?.orders} />
        <KpiCard label="Avg. order value" icon={Receipt} loading={!d} value={k?.aov} previous={p?.aov} format={money} />
        <KpiCard label="Units sold" icon={Package} loading={!d} value={k?.units} previous={p?.units} />
      </div>

      <Card
        className="mt-6" title="Sales trend" subtitle="Cancelled and returned orders are excluded"
        action={
          <div data-flat className="inline-flex border border-sand-light text-xs">
            {["revenue", "orders"].map((m) => (
              <button key={m} onClick={() => setMetric(m)} className={`px-3 py-1.5 capitalize transition ${metric === m ? "bg-charcoal text-white" : "hover:bg-sand-light"}`}>{m}</button>
            ))}
          </div>
        }
      >
        <div className="h-80">{d ? <SalesChart data={d.series} metric={metric} group={d.range.group} /> : <Skeleton className="h-full w-full" />}</div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card title="Sales by period">
          {!d ? <Skeleton className="h-64 w-full" /> : (
            <div className="max-h-96 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-white text-xs uppercase tracking-widest text-charcoal/50">
                  <tr><th className="py-2 font-normal">Period</th><th className="py-2 text-right font-normal">Orders</th><th className="py-2 text-right font-normal">Revenue</th><th className="py-2 text-right font-normal">Avg. order</th></tr>
                </thead>
                <tbody>
                  {d.series.map((r) => (
                    <tr key={r.date} className="border-t border-sand-light">
                      <td className="py-2">{label(r.date)}</td>
                      <td className="py-2 text-right">{r.orders}</td>
                      <td className="py-2 text-right">{money(r.revenue)}</td>
                      <td className="py-2 text-right text-charcoal/60">{r.orders ? money(r.revenue / r.orders) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="sticky bottom-0 border-t-2 border-charcoal bg-white font-medium">
                    <td className="py-2">Total</td><td className="py-2 text-right">{k.orders}</td>
                    <td className="py-2 text-right">{money(k.revenue)}</td><td className="py-2 text-right">{money(k.aov)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>

        <Card title="Top products" subtitle="Top 20 by revenue">
          {!d ? <Skeleton className="h-64 w-full" /> : d.top_products.length === 0 ? (
            <p className="py-12 text-center text-sm text-charcoal/50">No sales in this period</p>
          ) : (
            <div className="max-h-96 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-white text-xs uppercase tracking-widest text-charcoal/50">
                  <tr><th className="py-2 font-normal">Product</th><th className="py-2 text-right font-normal">Units</th><th className="py-2 text-right font-normal">Revenue</th></tr>
                </thead>
                <tbody>
                  {d.top_products.map((r, i) => (
                    <tr key={`${r.product_id}-${r.name}`} className="border-t border-sand-light">
                      <td className="py-2"><span className="mr-2 text-xs text-charcoal/40">{i + 1}</span>{r.name}</td>
                      <td className="py-2 text-right">{r.units}</td>
                      <td className="py-2 text-right">{money(r.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Sales by category">{d ? <CategoryBars data={d.categories} /> : <Skeleton className="h-64 w-full" />}</Card>

        <Card title="Sales by city" subtitle="Top 8 cities">
          {!d ? <Skeleton className="h-64 w-full" /> : d.cities.length === 0 ? (
            <p className="py-12 text-center text-sm text-charcoal/50">No sales in this period</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-widest text-charcoal/50">
                <tr><th className="py-2 font-normal">City</th><th className="py-2 text-right font-normal">Orders</th><th className="py-2 text-right font-normal">Revenue</th></tr>
              </thead>
              <tbody>
                {d.cities.map((c) => (
                  <tr key={c.city} className="border-t border-sand-light">
                    <td className="py-2">{c.city}</td><td className="py-2 text-right">{c.orders}</td><td className="py-2 text-right">{money(c.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}