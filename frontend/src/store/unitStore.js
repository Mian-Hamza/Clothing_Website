import { create } from "zustand";
import { persist } from "zustand/middleware";

// "cm" or "in": the unit the shopper (or admin) prefers to see. Remembered in the browser.
export const useUnitStore = create(
  persist(
    (set) => ({
      unit: "cm",
      setUnit: (unit) => set({ unit: unit === "in" ? "in" : "cm" }),
    }),
    { name: "funoon-unit" }
  )
);