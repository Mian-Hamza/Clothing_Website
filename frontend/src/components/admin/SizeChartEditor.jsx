import toast from "react-hot-toast";
import { Plus} from "lucide-react";
import TrashButton from "../ui/TrashButton";
import UnitToggle from "../ui/UnitToggle";
import UnitInput from "../ui/UnitInput";
import { useUnitStore } from "../../store/unitStore";

const COLS = [
  ["chest_cm", "Chest"], ["waist_cm", "Waist"], ["hip_cm", "Hip"], ["shoulder_cm", "Shoulder"],
  ["sleeve_cm", "Sleeve"], ["length_cm", "Body length"], ["inseam_cm", "Inseam"],
];

// Tops only need chest, shoulder, sleeve and body length. Other garment types keep every column.
const TOP_HIDDEN = ["waist_cm", "hip_cm", "inseam_cm"];

const blank = (label = "") => ({ size_label: label, ...Object.fromEntries(COLS.map(([k]) => [k, ""])) });

// [size, chest, waist, hip, shoulder, sleeve, length]
const TEMPLATES = {
  "Men's top": [
    ["S", 92, 80, "", 43, 62, 70], ["M", 98, 86, "", 45, 63.5, 72],
    ["L", 104, 92, "", 47, 65, 74], ["XL", 110, 98, "", 49, 66.5, 76],
  ],
  "Women's top": [
    ["XS", 82, 64, 90, 36, 57, 95], ["S", 88, 70, 96, 38, 58, 97],
    ["M", 94, 76, 102, 40, 59, 99], ["L", 100, 82, 108, 42, 60, 101],
  ],
};
const fromTemplate = (rows, isTop) =>
  rows.map(([size, chest, waist, hip, shoulder, sleeve, length]) => ({
    ...blank(size),
    chest_cm: String(chest), waist_cm: isTop ? "" : String(waist), hip_cm: isTop ? "" : String(hip),
    shoulder_cm: String(shoulder), sleeve_cm: String(sleeve), length_cm: String(length),
  }));

export default function SizeChartEditor({ rows, onChange, variantSizes, garment = "upper_body" }) {
  const unit = useUnitStore((s) => s.unit);
  const isTop = garment === "upper_body";
  const cols = isTop ? COLS.filter(([k]) => !TOP_HIDDEN.includes(k)) : COLS;
  const update = (i, key, value) => onChange(rows.map((r, n) => (n === i ? { ...r, [key]: value } : r)));

  const syncSizes = () => {
    const have = new Set(rows.map((r) => r.size_label));
    const missing = variantSizes.filter((s) => s && !have.has(s));
    if (!missing.length) return toast("Every size already has a row");
    onChange([...rows, ...missing.map((s) => blank(s))]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-xl text-sm text-charcoal/60">
          Body measurements in <b>{unit === "in" ? "inches" : "cm"}</b> for each size. Type them in whichever unit you
          like: they are stored in cm and customers can view the chart in cm or inches. The AI Size Advisor reads this
          table, so accurate numbers mean better recommendations. Chest{isTop ? "" : ", waist and hip"} {isTop ? "is" : "are"} the full measurement around the body.
        </p>
        <UnitToggle />
      </div>

      <div className="flex flex-wrap gap-2">
        {Object.entries(TEMPLATES).map(([name, data]) => (
          <button
            key={name} type="button"
            onClick={() => { onChange(fromTemplate(data, isTop)); toast.success(`${name} template loaded`); }}
            className="border border-sand bg-white px-3 py-2 text-xs transition hover:bg-sand"
          >
            Load {name} template
          </button>
        ))}
        <button type="button" onClick={syncSizes} className="border border-sand bg-white px-3 py-2 text-xs transition hover:bg-sand">
          Add rows for my variant sizes
        </button>
      </div>

      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-xs uppercase tracking-widest text-charcoal/50">
              <tr>
                <th className="pb-2 pr-2 font-normal">Size</th>
                {cols.map(([k, label]) => <th key={k} className="pb-2 pr-2 font-normal">{label} ({unit})</th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-sand-light">
                  <td className="py-2 pr-2"><input value={r.size_label} onChange={(e) => update(i, "size_label", e.target.value)} className="input !w-16 !px-2 !py-2" /></td>
                  {cols.map(([k]) => (
                    <td key={k} className="py-2 pr-2">
                      <UnitInput unit={unit} value={r[k]} onChange={(v) => update(i, k, v)} className="input !w-20 !px-2 !py-2" />
                    </td>
                  ))}
                  <td className="py-2 text-right">
                    <TrashButton size={16} label="Remove row" onClick={() => onChange(rows.filter((_, n) => n !== i))} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-charcoal/50">No size chart yet. Load a template or add rows.</p>
      )}

      <button type="button" onClick={() => onChange([...rows, blank()])} className="flex items-center gap-2 text-xs uppercase tracking-widest hover:text-sand-dark">
        <Plus size={14} /> Add row
      </button>
    </div>
  );
}