import { Minus, Plus } from "lucide-react";

export default function QtySelector({ value, max, onChange }) {
  return (
    <div className="inline-flex items-center border border-sand-light bg-white">
      <button
        type="button"
        className="p-3 disabled:opacity-30"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        aria-label="Decrease quantity"
      >
        <Minus size={14} />
      </button>
      <span className="w-10 text-center text-sm">{value}</span>
      <button
        type="button"
        className="p-3 disabled:opacity-30"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label="Increase quantity"
      >
        <Plus size={14} />
      </button>
    </div>
  );
}