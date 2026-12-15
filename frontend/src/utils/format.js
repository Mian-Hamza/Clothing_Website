export const formatPrice = (n) => `Rs. ${Number(n || 0).toLocaleString("en-PK")}`;

export const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });