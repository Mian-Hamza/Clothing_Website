import { useState } from "react";
import toast from "react-hot-toast";
import { useAuthStore } from "../../store/authStore";
import { useUnitStore } from "../../store/unitStore";
import { getErrorMessage } from "../../services/api";
import { feetInches } from "../../utils/units";
import UnitToggle from "../ui/UnitToggle";
import UnitInput from "../ui/UnitInput";

const FIELDS = [
  { key: "height", label: "Height", kind: "length", tip: "Stand straight, measure from head to floor." },
  { key: "weight", label: "Weight", kind: "weight", tip: "Optional, helps the AI with fit." },
  { key: "chest", label: "Chest", kind: "length", tip: "Around the fullest part of your chest." },
  { key: "waist", label: "Waist", kind: "length", tip: "Around your natural waistline." },
  { key: "hip", label: "Hip", kind: "length", tip: "Around the fullest part of your hips." },
  { key: "shoulder", label: "Shoulder", kind: "length", tip: "Across the back, from one shoulder edge to the other." },
  { key: "sleeve", label: "Sleeve length", kind: "length", tip: "From shoulder edge down to the wrist." },
  { key: "length", label: "Body length", kind: "length", tip: "From the base of the neck to where you want the garment to end." },
  { key: "inseam", label: "Inseam", kind: "length", tip: "Inside leg, from crotch to ankle." },
];

export default function MeasurementsTab() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const unit = useUnitStore((s) => s.unit);
  const saved = user.body_measurements || {};

  // Values are kept in cm / kg; the boxes convert to inches / pounds while you type
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map((f) => [f.key, saved[f.key] ?? ""]))
  );
  const [busy, setBusy] = useState(false);

  const unitLabel = (f) => (f.kind === "weight" ? (unit === "in" ? "lb" : "kg") : unit);

  const onSubmit = async (e) => {
    e.preventDefault();
    const body_measurements = {};
    for (const f of FIELDS) {
      if (values[f.key] !== "") body_measurements[f.key] = Number(values[f.key]);
    }
    setBusy(true);
    try {
      await updateProfile({ body_measurements });
      toast.success("Measurements saved");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save measurements"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h2 className="font-display text-2xl">My measurements</h2>
        <UnitToggle />
      </div>
      <p className="mb-8 mt-2 max-w-xl text-sm text-charcoal/60">
        Save your body measurements once, in centimetres or inches. Our AI Size Advisor will use them to recommend your
        perfect size on every product. Use a soft measuring tape and measure over light clothing.
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="label" htmlFor={f.key}>{f.label} ({unitLabel(f)})</label>
            <UnitInput
              id={f.key}
              unit={unit}
              kind={f.kind}
              value={values[f.key]}
              onChange={(v) => setValues({ ...values, [f.key]: v })}
              className="input"
            />
            <p className="mt-1 text-xs text-charcoal/50">
              {f.tip}
              {f.key === "height" && unit === "in" && values.height !== "" && ` (${feetInches(values.height)})`}
            </p>
          </div>
        ))}
      </div>

      <button disabled={busy} className="btn-primary mt-8 disabled:opacity-60">
        {busy ? "Saving..." : "Save measurements"}
      </button>
    </form>
  );
}