import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MAX_QTY_PER_ITEM, calcShipping } from "../utils/constants";

/*
  Cart item shape:
  { variantId, productId, slug, name, image, size, color, price, stock, quantity }
*/
export const useCartStore = create(
  persist(
    (set) => ({
      items: [],

      addItem: (item, qty = 1) =>
        set((state) => {
          const limit = Math.max(0, Math.min(MAX_QTY_PER_ITEM, item.stock));
          if (limit === 0) return state;

          const existing = state.items.find((i) => i.variantId === item.variantId);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.variantId === item.variantId
                  ? { ...i, stock: item.stock, quantity: Math.min(limit, i.quantity + qty) }
                  : i
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity: Math.min(limit, qty) }] };
        }),

      updateQty: (variantId, quantity) =>
        set((state) => ({
          items: state.items.map((i) => {
            if (i.variantId !== variantId) return i;
            const limit = Math.min(MAX_QTY_PER_ITEM, i.stock);
            return { ...i, quantity: Math.max(1, Math.min(limit, quantity)) };
          }),
        })),

      removeItem: (variantId) =>
        set((state) => ({ items: state.items.filter((i) => i.variantId !== variantId) })),

      // Refresh saved image addresses: { [variantId]: url }
      setImages: (map) =>
        set((state) => ({
          items: state.items.map((i) => (map[i.variantId] ? { ...i, image: map[i.variantId] } : i)),
        })),

      clear: () => set({ items: [] }),
    }),
    { name: "funoon_cart" }
  )
);

// Selectors (use like: const count = useCartStore(selectCartCount))
export const selectCartCount = (s) => s.items.reduce((sum, i) => sum + i.quantity, 0);
export const selectCartSubtotal = (s) => s.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
export const selectCartShipping = (s) => calcShipping(selectCartSubtotal(s));