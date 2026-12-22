import { useUnitStore } from "../../store/unitStore";

export default function UnitToggle({ dark = false, className = "" }) {
  const unit = useUnitStore((s) => s.unit);
  const setUnit = useUnitStore((s) => s.setUnit);

  const base = "px-3 py-1 text-xs uppercase tracking-widest transition";
  const on = dark ? "bg-sand text-charcoal" : "bg-charcoal text-white";
  const off = dark ? "text-white/70 hover:text-white" : "text-charcoal/60 hover:text-charcoal";

  return (
    <div
      role="group"
      aria-label="Measurement unit"
      className={`inline-flex overflow-hidden border ${dark ? "border-white/30" : "border-sand"} ${className}`}
    >
      {["cm", "in"].map((u) => (
        <button key={u} type="button" onClick={() => setUnit(u)} aria-pressed={unit === u} className={`${base} ${unit === u ? on : off}`}>
          {u}
        </button>
      ))}
    </div>
  );
}