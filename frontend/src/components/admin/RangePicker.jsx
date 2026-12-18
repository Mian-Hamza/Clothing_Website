import { PRESETS, presetRange } from "../../utils/admin";

export default function RangePicker({ value, onChange, custom = false }) {
  const active = PRESETS.find((p) => {
    const r = presetRange(p.days);
    return r.from === value.from && r.to === value.to;
  });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div data-flat className="inline-flex border border-sand-light bg-white">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => onChange(presetRange(p.days))}
            className={`px-3.5 py-2 text-xs tracking-widest transition ${
              active?.days === p.days ? "bg-charcoal text-white" : "hover:bg-sand-light"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      {custom && (
        <div className="flex items-center gap-2">
          <input
            type="date" value={value.from} max={value.to}
            onChange={(e) => e.target.value && onChange({ ...value, from: e.target.value })}
            className="input !w-auto !px-3 !py-2"
          />
          <span className="text-charcoal/40">to</span>
          <input
            type="date" value={value.to} min={value.from}
            onChange={(e) => e.target.value && onChange({ ...value, to: e.target.value })}
            className="input !w-auto !px-3 !py-2"
          />
        </div>
      )}
    </div>
  );
}