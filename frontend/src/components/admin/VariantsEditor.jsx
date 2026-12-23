import { useState } from "react";
import toast from "react-hot-toast";
import { Plus } from "lucide-react";
import TrashButton from "../ui/TrashButton";
import { guessColor } from "../../utils/colors";

const SIZE_CHOICES = ["XS", "S", "M", "L", "XL", "XXL"];
const ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
const idx = (s) => {
  const i = ORDER.indexOf(String(s).toUpperCase());
  return i === -1 ? 99 : i;
};
const sortVariants = (list) =>
  [...list].sort(
    (a, b) =>
      a.color.localeCompare(b.color) ||
      idx(a.size) - idx(b.size) ||
      String(a.size).localeCompare(String(b.size), undefined, { numeric: true })
  );

export default function VariantsEditor({ variants, onChange }) {
  const [sizes, setSizes] = useState(new Set(["S", "M", "L"]));
  const [colors, setColors] = useState("");
  const [stock, setStock] = useState("10");

  const toggleSize = (s) => {
    const next = new Set(sizes);
    next.has(s) ? next.delete(s) : next.add(s);
    setSizes(next);
  };

  const colorNames = [...new Set(variants.map((v) => v.color.trim()).filter((c) => c && c !== "Default"))];
  const hexOf = (name) =>
    variants.find((v) => v.color.trim() === name && v.color_hex)?.color_hex || guessColor(name) || "#C6AD91";
  const setHex = (name, hex) =>
    onChange(variants.map((v) => (v.color.trim() === name ? { ...v, color_hex: hex.toUpperCase() } : v)));

  const generate = () => {
    if (!sizes.size) return toast.error("Select at least one size");
    const colorList = colors.split(",").map((c) => c.trim()).filter(Boolean);
    const list = colorList.length ? colorList : ["Default"];
    const existing = new Set(variants.map((v) => `${v.size}|${v.color}`));
    const added = [];
    for (const c of list) {
      const hex = c === "Default" ? "" : hexOf(c);
      for (const s of SIZE_CHOICES.filter((x) => sizes.has(x))) {
        if (!existing.has(`${s}|${c}`)) added.push({ size: s, color: c, color_hex: hex, stock, price_override: "" });
      }
    }
    if (!added.length) return toast("Those variants already exist");
    onChange(sortVariants([...variants, ...added]));
    toast.success(`${added.length} variant${added.length === 1 ? "" : "s"} added`);
  };

  const update = (i, patch) => onChange(variants.map((v, n) => (n === i ? { ...v, ...patch } : v)));
  const totalStock = variants.reduce((s, v) => s + (Number(v.stock) || 0), 0);

  return (
    <div className="space-y-5">
      <div className="space-y-4 bg-beige p-4">
        <div>
          <p className="label">Sizes</p>
          <div className="flex flex-wrap gap-2">
            {SIZE_CHOICES.map((s) => (
              <button
                key={s} type="button" onClick={() => toggleSize(s)}
                className={`h-10 min-w-10 border px-3 text-sm transition ${
                  sizes.has(s) ? "border-charcoal bg-charcoal text-white" : "border-sand-light bg-white hover:border-charcoal"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_120px_auto] sm:items-end">
          <div>
            <label className="label">Colours (comma separated)</label>
            <input value={colors} onChange={(e) => setColors(e.target.value)} placeholder="Burgundy, Black (leave empty for one colour)" className="input" />
          </div>
          <div>
            <label className="label">Stock each</label>
            <input type="number" min="0" value={stock} onChange={(e) => setStock(e.target.value)} className="input" />
          </div>
          <button type="button" onClick={generate} className="btn-primary !py-3">Add variants</button>
        </div>
      </div>

      {/* Colour swatches */}
      {colorNames.length > 0 && (
        <div>
          <p className="label">Colour swatches shown to customers</p>
          <div className="flex flex-wrap gap-3">
            {colorNames.map((name) => (
              <label key={name} className="flex cursor-pointer items-center gap-3 border border-sand-light bg-white px-3 py-2 text-sm">
                <input
                  type="color" value={hexOf(name)} onChange={(e) => setHex(name, e.target.value)}
                  className="h-8 w-8 cursor-pointer border-0 bg-transparent p-0"
                  aria-label={`Swatch colour for ${name}`}
                />
                <span>
                  {name}
                  <span className="block text-[11px] uppercase text-charcoal/50">{hexOf(name)}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-charcoal/50">Click a swatch to pick the exact shade.</p>
        </div>
      )}

      {variants.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-xs uppercase tracking-widest text-charcoal/50">
              <tr>
                <th className="pb-2 pr-3 font-normal">Size</th>
                <th className="pb-2 pr-3 font-normal">Colour</th>
                <th className="pb-2 pr-3 font-normal">Stock</th>
                <th className="pb-2 pr-3 font-normal">Price override</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {variants.map((v, i) => (
                <tr key={i} className="border-t border-sand-light">
                  <td className="py-2 pr-3"><input value={v.size} onChange={(e) => update(i, { size: e.target.value })} className="input !w-20 !px-3 !py-2" /></td>
                  <td className="py-2 pr-3"><input value={v.color} onChange={(e) => update(i, { color: e.target.value })} className="input !px-3 !py-2" /></td>
                  <td className="py-2 pr-3"><input type="number" min="0" value={v.stock} onChange={(e) => update(i, { stock: e.target.value })} className="input !w-24 !px-3 !py-2" /></td>
                  <td className="py-2 pr-3"><input type="number" min="0" value={v.price_override} placeholder="Same as product" onChange={(e) => update(i, { price_override: e.target.value })} className="input !w-36 !px-3 !py-2" /></td>
                  <td className="py-2 text-right">
                    <TrashButton size={16} label="Remove variant" onClick={() => onChange(variants.filter((_, n) => n !== i))} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-charcoal/50">No variants yet. Choose sizes above and click "Add variants".</p>
      )}

      <div className="flex items-center justify-between">
        <button
          type="button" className="flex items-center gap-2 text-xs uppercase tracking-widest hover:text-sand-dark"
          onClick={() => onChange([...variants, { size: "", color: "Default", color_hex: "", stock: "0", price_override: "" }])}
        >
          <Plus size={14} /> Add a row manually
        </button>
        <p className="text-xs text-charcoal/60">Total stock: <b>{totalStock}</b></p>
      </div>
    </div>
  );
}