// Everything is STORED in centimetres (and kilograms). These helpers only convert for display and typing.
export const CM_PER_IN = 2.54;
export const LB_PER_KG = 2.2046226;

export const round = (n, d = 1) => Math.round(Number(n) * 10 ** d) / 10 ** d;
export const cmToIn = (cm) => Number(cm) / CM_PER_IN;
export const inToCm = (inch) => Number(inch) * CM_PER_IN;
export const kgToLb = (kg) => Number(kg) * LB_PER_KG;
export const lbToKg = (lb) => Number(lb) / LB_PER_KG;

// A length for a table cell: "36.2" in inches or "92" in cm ("–" when empty)
export const fmtLen = (cm, unit) => {
  if (cm === null || cm === undefined || cm === "") return "–";
    // Whole numbers in cm (50.8 shows as 51); inches keep one decimal only when needed (31.5)
  return String(unit === "in" ? round(cmToIn(cm), 1) : Math.round(Number(cm)));
};

// A measurement with its unit: "36.2 in", "92 cm", "70 kg" or "154 lb"
export const fmtMeasure = (key, value, unit) => {
  if (key === "weight") return unit === "in" ? `${round(kgToLb(value), 0)} lb` : `${value} kg`;
  return `${fmtLen(value, unit)} ${unit === "in" ? "in" : "cm"}`;
};

// 175 cm -> "5 ft 9 in"
export const feetInches = (cm) => {
  const total = Math.round(cmToIn(cm));
  return `${Math.floor(total / 12)} ft ${total % 12} in`;
};