const NAMED = {
  black: "#111111", white: "#FFFFFF", offwhite: "#F4F1EA", ivory: "#FFFFF0", cream: "#F5EEDC", beige: "#D9C7A7",
  sand: "#C6AD91", tan: "#B8956A", camel: "#C19A6B", khaki: "#BDB76B", brown: "#6B4226", chocolate: "#4A2C1A",
  coffee: "#5A3A29", burgundy: "#7B1E3A", maroon: "#6D1F2B", wine: "#5E1A2E", red: "#C0262D", rust: "#B5502C",
  pink: "#E7A1B0", rose: "#C97B8B", peach: "#F2BFA0", orange: "#E07B39", mustard: "#D4A017", yellow: "#E8C547",
  gold: "#C9A227", green: "#2F7D4F", olive: "#6B7339", sage: "#9CAF88", mint: "#BFE3CF", teal: "#1F7A7A",
  navy: "#1B2A49", blue: "#2F5DA8", sky: "#8EC5E8", denim: "#3B5B8C", purple: "#6B3FA0", lavender: "#B9A7D9",
  grey: "#8A8A8A", gray: "#8A8A8A", charcoal: "#2B2B2B", silver: "#C0C0C0",
};

export const guessColor = (name) => {
  const key = String(name || "").toLowerCase().replace(/[^a-z\s]/g, " ").trim();
  if (!key) return null;
  if (NAMED[key.replace(/\s+/g, "")]) return NAMED[key.replace(/\s+/g, "")];
  for (const w of key.split(/\s+/)) if (NAMED[w]) return NAMED[w];
  return null;
};

export const swatchColor = (name, hex) => (/^#[0-9a-f]{6}$/i.test(hex || "") ? hex : guessColor(name) || "#C6AD91");

export const isLight = (hex) => {
  const n = parseInt(String(hex).slice(1), 16);
  if (Number.isNaN(n)) return false;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.82;
};