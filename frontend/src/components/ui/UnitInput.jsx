import { useState } from "react";
import { cmToIn, inToCm, kgToLb, lbToKg, round } from "../../utils/units";

// A number box that SHOWS inches (or pounds) but always reports centimetres (or kilograms).
//   value:    the stored value in cm / kg (string or number, "" when empty)
//   onChange: called with the stored value as a string
//   unit:     "cm" or "in"
//   kind:     "length" (cm <-> in) or "weight" (kg <-> lb)
export default function UnitInput({ value, onChange, unit, kind = "length", ...rest }) {
  const [draft, setDraft] = useState(null); // text being typed, so "38." can be typed freely
  const inch = unit === "in";

  const toDisplay = (stored) => {
    if (stored === "" || stored === null || stored === undefined) return "";
    if (!inch) return String(stored);
    return String(kind === "weight" ? round(kgToLb(stored), 1) : round(cmToIn(stored), 1));
  };
  const toStored = (shown) => {
    if (shown === "" || !inch) return shown;
    const n = Number(shown);
    if (!Number.isFinite(n)) return "";
    return String(round(kind === "weight" ? lbToKg(n) : inToCm(n), 1));
  };

  const shown = draft ?? toDisplay(value);

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      value={shown}
      onFocus={() => setDraft(toDisplay(value))}
      onBlur={() => setDraft(null)}
      onChange={(e) => {
        const text = e.target.value;
        if (!/^\d*\.?\d*$/.test(text)) return;
        setDraft(text);
        onChange(toStored(text));
      }}
    />
  );
}