import { useEffect, useRef, useState } from "react";
import { animate } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { pctChange } from "../../utils/admin";
import { Skeleton } from "./AdminUI";

// Smoothly counts from the old number to the new one
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString("en-PK") }) {
  const [shown, setShown] = useState(value);
  const last = useRef(value);

  useEffect(() => {
    const controls = animate(last.current, value, {
      duration: 0.9,
      ease: "easeOut",
      onUpdate: (v) => {
        last.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [value]);

  return <>{format(shown)}</>;
}

export default function KpiCard({ label, icon: Icon, value, previous, format, loading }) {
  const delta = loading ? 0 : pctChange(value, previous);
  const up = delta === null || delta >= 0;

  return (
    <div className="rounded-2xl bg-white p-5 shadow-soft">
      <div className="flex items-start justify-between">
        <p className="text-xs uppercase tracking-widest text-charcoal/60">{label}</p>
        <span className="flex h-9 w-9 items-center justify-center bg-beige text-sand-dark"><Icon size={18} /></span>
      </div>
      {loading ? (
        <>
          <Skeleton className="mt-5 h-8 w-32" />
          <Skeleton className="mt-3 h-3 w-24" />
        </>
      ) : (
        <>
          <p className="mt-4 font-display text-3xl"><CountUp value={value} format={format} /></p>
          <p className={`mt-2 flex items-center gap-1 text-xs ${up ? "text-green-700" : "text-red-700"}`}>
            {delta === null ? (
              "New activity"
            ) : (
              <>
                {up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                {Math.abs(delta).toFixed(1)}%
              </>
            )}
            <span className="text-charcoal/50">vs previous period</span>
          </p>
        </>
      )}
    </div>
  );
}