import { useState } from "react";
import toast from "react-hot-toast";
import { useAuthStore } from "../../store/authStore";
import { getErrorMessage } from "../../services/api";

const FIELDS = [
  { key: "height", label: "Height (cm)", tip: "Stand straight, measure from head to floor." },
  { key: "weight", label: "Weight (kg)", tip: "Optional, helps the AI with fit." },
  { key: "chest", label: "Chest (cm)", tip: "Around the fullest part of your chest." },
  { key: "waist", label: "Waist (cm)", tip: "Around your natural waistline." },
  { key: "hip", label: "Hip (cm)", tip: "Around the fullest part of your hips." },
  { key: "shoulder", label: "Shoulder (cm)", tip: "Across the back, from one shoulder edge to the other." },
  { key: "sleeve", label: "Sleeve length (cm)", tip: "From shoulder edge down to the wrist." },
  { key: "length", label: "Body length (cm)", tip: "From the base of the neck to where you want the garment to end." },
  { key: "inseam", label: "Inseam (cm)", tip: "Inside leg, from crotch to ankle." },
];

export default function MeasurementsTab() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const saved = user.body_measurements || {};

  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELDS.map((f) => [f.key, saved[f.key] ?? ""]))
  );
  const [busy, setBusy] = useState(false);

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
      <h2 className="font-display text-2xl">My measurements</h2>
      <p className="mb-8 mt-2 max-w-xl text-sm text-charcoal/60">
        Save your body measurements once. Our AI Size Advisor will use them to recommend your perfect
        size on every product. Use a soft measuring tape and measure over light clothing.
      </p>

      <div className="grid gap-5 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label className="label" htmlFor={f.key}>{f.label}</label>
            <input id={f.key} type="number" step="0.1" min="0" max="300" value={values[f.key]}
              onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} className="input" />
            <p className="mt-1 text-xs text-charcoal/50">{f.tip}</p>
          </div>
        ))}
      </div>

      <button disabled={busy} className="btn-primary mt-8 disabled:opacity-60">
        {busy ? "Saving..." : "Save measurements"}
      </button>
    </form>
  );
}