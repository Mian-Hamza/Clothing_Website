const TZ = "Asia/Karachi";

export const todayYmd = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });
export const shiftYmd = (ymd, days) =>
  new Date(Date.parse(`${ymd}T00:00:00Z`) + days * 86400000).toISOString().slice(0, 10);

export const PRESETS = [
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "1Y", days: 365 },
];
export const presetRange = (days) => {
  const to = todayYmd();
  return { from: shiftYmd(to, -(days - 1)), to };
};

export const formatCompact = (n) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n || 0);

export const shortDate = (ymd) =>
  new Date(`${ymd}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export const monthLabel = (ymd) =>
  new Date(`${ymd}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

export const formatTime = (d) => new Date(d).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

// null means "no earlier data to compare with"
export const pctChange = (cur, prev) => {
  if (!prev) return cur ? null : 0;
  return ((cur - prev) / prev) * 100;
};