import { create } from "zustand";

export const useUiStore = create((set) => ({
  cartOpen: false,
  openCart: () => set({ cartOpen: true }),
  closeCart: () => set({ cartOpen: false }),

  // quick add: the mini window opened from the cart icon on a product card
  quickAdd: null, // { slug, color } or null
  openQuickAdd: (slug, color) => set({ quickAdd: { slug, color: color || null } }),
  closeQuickAdd: () => set({ quickAdd: null }),
}));