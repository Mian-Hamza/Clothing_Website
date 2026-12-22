import { useEffect } from "react";
import api from "../services/api";
import { useCartStore } from "../store/cartStore";

const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

// The photo to show for a cart line: the chosen colour's first photo, else a shared one, else the first
const pickImage = (product, color) => {
  const imgs = product?.images || [];
  if (!imgs.length) return null;
  const byColor = imgs.filter((i) => i.color && same(i.color, color));
  const shared = imgs.filter((i) => !i.color);
  return (byColor[0] || shared[0] || imgs[0]).url;
};

// A saved cart remembers each image address from the day the item was added. If a product's photos
// were replaced or moved since then, the old address is broken. This refreshes them from the shop.
export default function useFreshCartImages(active = true) {
  const items = useCartStore((s) => s.items);
  const setImages = useCartStore((s) => s.setImages);
  const key = items.map((i) => `${i.slug}:${i.color}:${i.variantId}`).join("|");

  useEffect(() => {
    if (!active || items.length === 0) return;
    let cancelled = false;

    (async () => {
      const slugs = [...new Set(items.map((i) => i.slug))].slice(0, 10);
      const products = {};
      await Promise.all(
        slugs.map(async (slug) => {
          try {
            const { data } = await api.get(`/products/${slug}`);
            products[slug] = data.product;
          } catch {
            /* product removed or offline: keep what we have */
          }
        })
      );
      if (cancelled) return;

      const updates = {};
      for (const item of items) {
        const url = pickImage(products[item.slug], item.color);
        if (url && url !== item.image) updates[item.variantId] = url;
      }
      if (Object.keys(updates).length) setImages(updates);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, key]);
}