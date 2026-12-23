import { Star } from "lucide-react";

// Shows a (possibly fractional) rating such as 4.3
export default function Stars({ value = 0, size = 16, className = "" }) {
  const pct = (Math.max(0, Math.min(5, Number(value) || 0)) / 5) * 100;
  const row = (cls) => (
    <span className={`flex ${cls}`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} size={size} fill="currentColor" strokeWidth={1.5} />
      ))}
    </span>
  );
  return (
    <span className={`relative inline-flex ${className}`} role="img" aria-label={`Rated ${Number(value).toFixed(1)} out of 5`}>
      {row("text-sand-light")}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pct}%` }}>
        {row("w-max text-amber-500")}
      </span>
    </span>
  );
}