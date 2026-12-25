import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  BarChart, Bar, PieChart, Pie, Cell,
} from "recharts";
import { formatPrice } from "../../utils/format";
import { formatCompact, shortDate, monthLabel } from "../../utils/admin";

export const STATUS_COLORS = {
  pending: "#E3D5C3",
  confirmed: "#C6AD91",
  processing: "#A88F72",
  shipped: "#171717",
  delivered: "#5B8C5A",
  cancelled: "#B5473E",
  returned: "#7A3B35",
};

const AXIS = { fontSize: 11, fill: "#17171799" };

function ChartTooltip({ active, payload, label, money, unit, labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-sand-light bg-white px-3 py-2 text-xs shadow-soft">
      <p className="mb-1 text-charcoal/60">{labelFormatter ? labelFormatter(label) : label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="font-medium">
          {money ? formatPrice(p.value) : `${Number(p.value).toLocaleString("en-PK")} ${unit || ""}`}
        </p>
      ))}
    </div>
  );
}

export function SalesChart({ data, metric = "revenue", group = "day" }) {
  const money = metric === "revenue";
  const labelFormatter = (d) =>
    group === "month" ? monthLabel(d) : group === "week" ? `Week of ${shortDate(d)}` : shortDate(d);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="sandFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C6AD91" stopOpacity={0.6} />
            <stop offset="100%" stopColor="#C6AD91" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E3D5C3" />
        <XAxis
          dataKey="date" tickFormatter={group === "month" ? monthLabel : shortDate}
          tick={AXIS} tickLine={false} axisLine={false} minTickGap={28}
        />
        <YAxis
          tickFormatter={money ? formatCompact : undefined} allowDecimals={false}
          tick={AXIS} tickLine={false} axisLine={false} width={46}
        />
        <Tooltip content={<ChartTooltip money={money} unit="orders" labelFormatter={labelFormatter} />} cursor={{ stroke: "#A88F72", strokeDasharray: 4 }} />
        <Area
          type="monotone" dataKey={metric} stroke="#171717" strokeWidth={2} fill="url(#sandFill)"
          animationDuration={700} activeDot={{ r: 5, fill: "#171717", stroke: "#fff", strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function StatusDonut({ data }) {
  const total = data.reduce((s, d) => s + d.count, 0);
  if (!total) return <p className="py-16 text-center text-sm text-charcoal/50">No orders in this period</p>;

  return (
    <div>
      <div className="relative mx-auto h-48 w-48">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data} dataKey="count" nameKey="status" innerRadius={58} outerRadius={84}
              paddingAngle={2} stroke="none" animationDuration={700}
            >
              {data.map((d) => <Cell key={d.status} fill={STATUS_COLORS[d.status] || "#C6AD91"} />)}
            </Pie>
            <Tooltip content={<ChartTooltip unit="orders" />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="font-display text-3xl">{total}</p>
          <p className="text-[10px] uppercase tracking-widest text-charcoal/50">orders</p>
        </div>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        {data.map((d) => (
          <li key={d.status} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0" style={{ background: STATUS_COLORS[d.status] }} />
            <span className="capitalize">{d.status}</span>
            <span className="ml-auto text-charcoal/60">{d.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CategoryBars({ data }) {
  if (!data.length) return <p className="py-12 text-center text-sm text-charcoal/50">No sales in this period</p>;
  return (
    <div style={{ height: Math.max(170, data.length * 48) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
          <XAxis type="number" hide />
          <YAxis
            type="category" dataKey="name" width={96} tick={{ fontSize: 12 }} tickLine={false} axisLine={false}
            tickFormatter={(v) => (v.length > 13 ? `${v.slice(0, 12)}…` : v)}
          />
          <Tooltip content={<ChartTooltip money />} cursor={{ fill: "#F5F0E8" }} />
          <Bar dataKey="revenue" fill="#C6AD91" radius={[0, 3, 3, 0]} animationDuration={700} barSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TopProductsList({ items }) {
  if (!items.length) return <p className="py-12 text-center text-sm text-charcoal/50">No sales in this period</p>;
  const max = Math.max(...items.map((i) => i.revenue), 1);
  return (
    <ul className="space-y-4">
      {items.map((p, i) => (
        <li key={`${p.product_id}-${p.name}`} className="flex items-center gap-3">
          <span className="w-4 text-xs text-charcoal/40">{i + 1}</span>
          {p.image_url ? (
            <img src={p.image_url} alt="" className="h-12 w-10 shrink-0 bg-sand-light object-cover" />
          ) : (
            <div className="h-12 w-10 shrink-0 bg-sand-light" />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <p className="truncate text-sm font-medium">{p.name}</p>
              <p className="shrink-0 text-sm">{formatPrice(p.revenue)}</p>
            </div>
            <div className="mt-1.5 h-1.5 bg-beige">
              <div className="h-1.5 bg-sand transition-all duration-700" style={{ width: `${(p.revenue / max) * 100}%` }} />
            </div>
            <p className="mt-1 text-xs text-charcoal/50">{p.units} sold · {p.orders} orders</p>
          </div>
        </li>
      ))}
    </ul>
  );
}