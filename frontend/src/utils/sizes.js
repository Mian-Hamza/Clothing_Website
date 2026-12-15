const ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

export const STANDARD_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

// Sorts S, M, L... in clothing order; unknown sizes (e.g. 38, 40) sort numerically after
export const sortSizes = (sizes) =>
  [...sizes].sort((a, b) => {
    const ia = ORDER.indexOf(String(a).toUpperCase());
    const ib = ORDER.indexOf(String(b).toUpperCase());
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return String(a).localeCompare(String(b), undefined, { numeric: true });
  });