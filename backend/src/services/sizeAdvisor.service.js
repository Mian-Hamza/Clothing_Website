// ---------- Measurement validation ----------
export const MEASUREMENT_RANGES = {
  height: [100, 230],
  weight: [30, 200],
  chest: [60, 170],
  waist: [50, 170],
  hip: [60, 180],
  shoulder: [25, 70],
  sleeve: [40, 90],
  length: [40, 160],
  inseam: [50, 120],
};

export const cleanMeasurements = (input) => {
  const clean = {};
  const rejected = [];
  if (!input || typeof input !== "object" || Array.isArray(input)) return { clean, rejected };
  for (const [key, [min, max]] of Object.entries(MEASUREMENT_RANGES)) {
    const raw = input[key];
    if (raw === undefined || raw === null || raw === "") continue;
    const n = Number(raw);
    if (Number.isFinite(n) && n >= min && n <= max) clean[key] = Math.round(n * 10) / 10;
    else rejected.push(key);
  }
  return { clean, rejected };
};

// ---------- Is this message about sizing at all? ----------
const SIZING_WORDS =
  /\b(size|sizes|fit|fits|fitting|recommend|suggest|measure|measurements?|chest|bust|waist|hips?|shoulders?|sleeves?|length|inseam|height|tall|weight|kg|lb|lbs|pounds?|ft|feet|foot|cm|inch|inches|tight|loose|snug|small|medium|large|xs|xl|xxl|bigger|smaller|saved|which|slim|baggy|oversized)\b/i;
const BARE_NUMBER = /^\s*\d{1,3}(\.\d+)?\s*(cm|in|inch|inches|")?\s*$/i;

export const isSizingMessage = (message, extracted) =>
  Object.keys(extracted).length > 0 || SIZING_WORDS.test(message) || BARE_NUMBER.test(message);

// ---------- Regex extraction (works without any AI) ----------
const PATTERNS = [
  ["sleeve", /sleeves?(?:\s+length)?/],
  ["length", /(?:body|shirt|kurta|dress|top)\s+length|length/],
  ["shoulder", /shoulders?(?:\s+width)?/],
  ["chest", /chest(?:\s+(?:width|size|circumference))?|bust/],
  ["waist", /waist(?:\s+size)?/],
  ["hip", /hips?/],
  ["inseam", /inseam|inside\s+leg/],
  ["height", /height/],
  ["weight", /weight/],
];

const NUMBER = String.raw`(\d{1,3}(?:\.\d+)?)`;
// optional unit; the lookahead stops "in" from matching the start of "inseam"
const UNIT = String.raw`(?:\s*(cm|centimeters?|inch(?:es)?|in|"|kgs?|lbs?|pounds?)(?![a-z]))?`;
const FILLER = String.raw`(?:\s*(?:is|are|=|:|of|about|around|approx\.?|-|,))*\s*`;

const toCm = (key, value, unit, preferred = "cm") => {
  if (/^(in|inch|inches|")$/.test(unit)) return value * 2.54;
  if (/^(lb|lbs|pound|pounds)$/.test(unit)) return value * 0.4536;
  if (!unit) {
    // No unit typed: use what the customer has chosen to see (inches or cm)
    if (preferred === "in") {
      if (key === "weight") return value * 0.4536;
      const [min, max] = MEASUREMENT_RANGES[key];
      if (value * 2.54 >= min && value * 2.54 <= max) return value * 2.54;
    }
    // "chest 40" can only be inches, because 40 cm is impossible for a chest
    if (key !== "weight") {
      const [min, max] = MEASUREMENT_RANGES[key];
      if (value < min && value * 2.54 >= min && value * 2.54 <= max) return value * 2.54;
    }
  }
  return value;
};

// Heights written as 5'9", 5 ft 9 in, 5ft or 5.9 feet
const FEET_INCHES = /\b(\d)(?:\.(\d+))?\s*(?:'|ft\.?|feet|foot)\s*(?:(\d{1,2}(?:\.\d+)?)\s*(?:"|''|in\b|inch(?:es)?\b)?)?/;

export const regexExtract = (message, preferred = "cm") => {
  // curly quotes from phones -> plain quotes
  let text = ` ${String(message).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')} `;
  const found = {};

  // Feet and inches first (5'9", 5 ft 9 in)
  const fi = text.match(FEET_INCHES);
  if (fi) {
    const feet = parseFloat(`${fi[1]}.${fi[2] || 0}`);
    const inches = fi[3] ? parseFloat(fi[3]) : 0;
    if (feet >= 3 && feet <= 7 && inches < 12) {
      found.height = Math.round((feet * 12 + inches) * 2.54 * 10) / 10;
      text = text.replace(fi[0], " ");
    }
  }

  const record = (key, m) => {
    found[key] = Math.round(toCm(key, parseFloat(m[1]), (m[2] || "").toLowerCase(), preferred) * 10) / 10;
    text = text.replace(m[0], " "); // never match the same words twice
  };

  // Pass 1: "chest 100", "chest is 40 inches"
  for (const [key, src] of PATTERNS) {
    const m = text.match(new RegExp(String.raw`\b(?:${src.source})\b${FILLER}${NUMBER}${UNIT}`, "i"));
    if (m) record(key, m);
  }
  // Pass 2: "40 inches chest", "64 cm sleeve"
  for (const [key, src] of PATTERNS) {
    if (found[key] !== undefined) continue;
    const m = text.match(new RegExp(String.raw`${NUMBER}${UNIT}\s*(?:of\s+)?(?:${src.source})\b`, "i"));
    if (m) record(key, m);
  }
  return found;
};

// ---------- Size recommendation ----------
// Which measurements matter for each kind of garment (higher = more important)
const WEIGHTS_BY_GARMENT = {
  upper_body: { chest: 4, shoulder: 1.5, sleeve: 1.5, length: 1, waist: 0.5 },
  dress: { chest: 3, waist: 2, hip: 3, shoulder: 1, sleeve: 1, length: 1 },
  lower_body: { waist: 4, hip: 3, inseam: 2, length: 1 },
};
const COLUMN = {
  chest: "chest_cm", waist: "waist_cm", hip: "hip_cm", shoulder: "shoulder_cm",
  sleeve: "sleeve_cm", length: "length_cm", inseam: "inseam_cm",
};
const CIRCUMFERENCE = new Set(["chest", "waist", "hip"]);

// How much bigger than the body we aim for (cm) on chest/waist/hip, by fit type
const TILT = { slim: 0, regular: 1, relaxed: 3, oversized: 5 };

const REQUIRED = { upper_body: ["chest"], dress: ["chest", "hip"], lower_body: ["waist", "hip"] };
const OPTIONAL = {
  upper_body: ["sleeve", "length", "shoulder"],
  dress: ["waist", "hip", "length"],
  lower_body: ["inseam", "hip"],
};

export const LABEL = {
  chest: "chest", waist: "waist", hip: "hip", shoulder: "shoulder width",
  sleeve: "sleeve length", length: "body length", inseam: "inseam",
};

const round1 = (n) => Math.round(n * 10) / 10;

export const recommendSize = ({ product, measurements, inStock }) => {
  const chart = product.size_chart || [];
  const garment = product.garment_category;

  if (garment === "accessory") return { ready: false, reason: "accessory" };
  if (chart.length === 0) return { ready: false, reason: "no_chart" };

  const weights = WEIGHTS_BY_GARMENT[garment] || WEIGHTS_BY_GARMENT.upper_body;
  const chartHas = (k) => chart.some((r) => r[COLUMN[k]] != null);
  const candidates = Object.keys(weights).filter((k) => measurements[k] != null && chartHas(k));

  const need = (REQUIRED[garment] || ["chest"]).filter(chartHas);
  const needKeys = need.length ? need : Object.keys(weights).filter(chartHas);
  if (!needKeys.some((k) => candidates.includes(k))) {
    return { ready: false, reason: "missing", missing_required: needKeys.map((k) => LABEL[k]) };
  }

  // Ignore secondary measurements that are wildly different from every size
  // (usually a typo, like a shoulder of 25 cm). Primary ones are never dropped.
  const ignored = [];
  const usable = candidates.filter((k) => {
    if (needKeys.includes(k)) return true;
    const gap = Math.min(
      ...chart.filter((r) => r[COLUMN[k]] != null).map((r) => Math.abs(Number(r[COLUMN[k]]) - measurements[k]))
    );
    if (gap > (CIRCUMFERENCE.has(k) ? 25 : 12)) {
      ignored.push(LABEL[k]);
      return false;
    }
    return true;
  });

  const tilt = TILT[product.fit_type] ?? 1;

  const scored = chart
    .map((row) => {
      let total = 0;
      let weightSum = 0;
      for (const k of usable) {
        if (row[COLUMN[k]] == null) continue;
        const target = measurements[k] + (CIRCUMFERENCE.has(k) ? tilt : 0);
        const diff = Number(row[COLUMN[k]]) - target;
        const penalty = diff < 0 ? Math.abs(diff) * 2 : diff; // too small is worse than too big
        total += penalty * weights[k];
        weightSum += weights[k];
      }
      return { row, score: weightSum ? total / weightSum : Infinity };
    })
    .sort((a, b) => a.score - b.score);

  const best = scored[0];
  const recommended = best.row.size_label;

  const notes = usable
    .filter((k) => best.row[COLUMN[k]] != null)
    .map((k) => {
      const d = round1(Number(best.row[COLUMN[k]]) - measurements[k]);
      let verdict = "good";
      if (CIRCUMFERENCE.has(k)) {
        if (d < -1) verdict = "snug";
        else if (d > 6) verdict = "roomy";
      } else {
        if (d > 2) verdict = "longer";
        else if (d < -2) verdict = "shorter";
      }
      return { measurement: LABEL[k], diff_cm: d, diff_in: round1(d / 2.54), verdict };
    });

  let alternative = null;
  if (scored[1] && scored[1].score - best.score <= 3) {
    alternative = {
      size: scored[1].row.size_label,
      direction: chart.indexOf(scored[1].row) > chart.indexOf(best.row) ? "larger" : "smaller",
    };
  }

  const primaryKey = needKeys.find((k) => usable.includes(k));
  const outsideRange = Math.abs(Number(best.row[COLUMN[primaryKey]]) - measurements[primaryKey]) > 8;

  const missingOptional = (OPTIONAL[garment] || []).filter(
    (k) => chartHas(k) && measurements[k] == null
  );

  return {
    ready: true,
    recommended,
    alternative,
    notes,
    used: usable.map((k) => LABEL[k]),
    ignored,
    confidence: usable.length >= 3 ? "high" : usable.length === 2 ? "medium" : "low",
    outside_range: outsideRange,
    in_stock: inStock.includes(recommended),
    in_stock_sizes: inStock,
    missing_optional: missingOptional.map((k) => LABEL[k]),
  };
};

// ---------- Replies used when the AI is unavailable ----------
export const OFFTOPIC_REPLY =
  "I can only help with sizing and fit. Tell me your measurements, like chest 100, sleeve 64 and body length 73, and I'll find your best size.";

export const offtopicReply = (unit = "cm") =>
  unit === "in"
    ? "I can only help with sizing and fit. Tell me your measurements, like chest 40, sleeve 25 and body length 29 (in inches), and I'll find your best size."
    : OFFTOPIC_REPLY;

// Shows stored cm/kg values in the unit the customer prefers, for the AI to quote
export const displayMeasurements = (measurements, unit = "cm") =>
  Object.fromEntries(
    Object.entries(measurements).map(([k, v]) => [
      k,
      k === "weight"
        ? unit === "in" ? `${Math.round(v * 2.2046)} lb` : `${v} kg`
        : unit === "in" ? `${round1(v / 2.54)} in` : `${v} cm`,
    ])
  );

export const fallbackReply = (product, r, unit = "cm") => {
  if (!r.ready) {
    if (r.reason === "no_chart") {
      return "This product doesn't have a size chart yet, so I can't recommend a size. Please contact us and we'll help.";
    }
    if (r.reason === "accessory") {
      return "This item doesn't need sizing. Pick any garment and I'll help you with its size.";
    }
    const need = r.missing_required.join(" or ");
    return `To recommend a size I need your ${need} (in cm or inches, measured around the fullest part). Sleeve length and body length make the result even more accurate.`;
  }

  let text = `Based on your measurements, I recommend size ${r.recommended} for the ${product.name}.`;
  const issues = r.notes.filter((n) => n.verdict !== "good");
  if (issues.length) {
    text +=
      " " +
      issues
        .map((n) => {
          const amount = unit === "in" ? `${Math.abs(n.diff_in)} in` : `${Math.abs(n.diff_cm)} cm`;
          if (n.verdict === "snug") return `The ${n.measurement} may feel a little snug.`;
          if (n.verdict === "roomy") return `The ${n.measurement} will feel roomy.`;
          return `The ${n.measurement} will be about ${amount} ${n.verdict}.`;
        })
        .join(" ");
  }
  if (r.alternative) {
    text += ` If you like a ${r.alternative.direction === "larger" ? "looser" : "closer"} fit, size ${r.alternative.size} is also close.`;
  }
  if (!r.in_stock) text += ` Note: size ${r.recommended} is currently sold out.`;
  if (r.ignored.length) {
    text += ` I ignored your ${r.ignored.join(", ")} because it looks unusually different from normal. Please double-check it.`;
  }
  if (r.outside_range) text += " Your measurements are outside our size chart, so please contact us for help.";
  if (r.missing_optional.length) text += ` Sharing your ${r.missing_optional.join(", ")} would make this more accurate.`;
  return text;
};