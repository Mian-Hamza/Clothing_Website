import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import { useCartStore } from "../../store/cartStore";
import { useUiStore } from "../../store/uiStore";
import { loadProduct } from "../../utils/quickAdd";
import { formatPrice } from "../../utils/format";
import { sortSizes } from "../../utils/sizes";
import { swatchColor, isLight } from "../../utils/colors";
import { cdn } from "../../utils/cdn";
import { MAX_QTY_PER_ITEM } from "../../utils/constants";
import QtySelector from "../ui/QtySelector";
import AddToCartButton from "../ui/AddToCartButton";

const FALLBACK = "https://placehold.co/800x1000/E3D5C3/171717?text=Funoon";
const CLOSE_AFTER_ADD_MS = 1300; // how long the tick animation plays before the window closes
const BADGE_RED = "#5A0A0A";
const SAVE_RED = "#6E1515";

const sameColor = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

function Panel({ slug, startColor, onClose }) {
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);

  const [product, setProduct] = useState(null);
  const [failed, setFailed] = useState(false);
  const [color, setColor] = useState(startColor || "");
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const closeTimer = useRef(null);

  useEffect(() => {
    let ignore = false;
    loadProduct(slug)
      .then((p) => {
        if (ignore) return;
        setProduct(p);
        const colors = [...new Set(p.variants.map((v) => v.color))];
        const wanted = colors.find((c) => sameColor(c, startColor));
        const inStock = colors.find((c) => p.variants.some((v) => v.color === c && v.stock > 0));
        setColor(wanted || inStock || colors[0] || "");
      })
      .catch(() => !ignore && setFailed(true));
    return () => {
      ignore = true;
    };
  }, [slug, startColor]);

  // lock the page behind, Esc closes
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(closeTimer.current);
      // the cart drawer may have opened meanwhile and needs the lock
      document.body.style.overflow = useUiStore.getState().cartOpen ? "hidden" : prev;
    };
  }, [onClose]);

  // ----- derived data -----
  const variants = product?.variants || [];
  const colors = [...new Set(variants.map((v) => v.color))];
  const colorOptions = [];
  for (const v of variants) {
    const found = colorOptions.find((c) => c.name === v.color);
    if (!found) colorOptions.push({ name: v.color, hex: v.color_hex || null });
    else if (!found.hex && v.color_hex) found.hex = v.color_hex;
  }
  const sizes = sortSizes([...new Set(variants.map((v) => v.size))]);
  const variantFor = (s, c) => variants.find((v) => v.size === s && v.color === c);
  const selected = size ? variantFor(size, color) : null;
  const colorStock = variants.filter((v) => v.color === color).reduce((n, v) => n + v.stock, 0);

  const unit = Number(selected?.price_override ?? product?.price ?? 0);
  const compare = Number(product?.compare_at_price || 0);
  const onSale = compare > unit;
  const discount = onSale ? Math.round((1 - unit / compare) * 100) : 0;
  const maxQty = selected ? Math.min(MAX_QTY_PER_ITEM, selected.stock) : MAX_QTY_PER_ITEM;

  // photos of the chosen colour first, then shared photos (same rule as the product page)
  const all = product?.images?.length ? product.images : [{ url: FALLBACK }];
  const byColor = all.filter((i) => i.color && sameColor(i.color, color));
  const shared = all.filter((i) => !i.color);
  const images = byColor.length ? [...byColor, ...shared] : shared.length ? shared : all;

  const pickColor = (c) => {
    setColor(c);
    if (size && !variantFor(size, c)) setSize("");
    setQty(1);
  };

  const lineItem = () => ({
    variantId: Number(selected.id),
    productId: Number(product.id),
    slug: product.slug,
    name: product.name,
    image: images[0].url,
    size,
    color,
    price: unit,
    stock: selected.stock,
  });

  const check = () => {
    if (!selected) {
      toast.error("Please select a size");
      return false;
    }
    if (selected.stock === 0) {
      toast.error("This size is sold out");
      return false;
    }
    return true;
  };

  const add = () => {
    if (!check()) return false;
    addItem(lineItem(), qty);
    toast.success("Added to cart");
    closeTimer.current = setTimeout(() => {
      onClose();
      useUiStore.getState().openCart();
    }, CLOSE_AFTER_ADD_MS);
    return true;
  };

  const buyNow = () => {
    if (!check()) return;
    addItem(lineItem(), qty);
    onClose();
    navigate("/checkout");
  };

  const detailsHref = `/product/${slug}${colors.length > 1 && color ? `?color=${encodeURIComponent(color)}` : ""}`;

  return (
    <motion.div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-charcoal/55 p-3 backdrop-blur-sm sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={product ? `Quick add ${product.name}` : "Quick add"}
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative grid max-h-[92vh] w-full max-w-4xl overflow-y-auto bg-white shadow-soft md:h-[min(86vh,640px)] md:grid-cols-2 md:overflow-hidden"
      >
        <button
          type="button" onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-charcoal transition hover:rotate-90"
        >
          <X size={20} />
        </button>

        {failed ? (
          <div className="col-span-full p-12 text-center">
            <p className="font-display text-2xl">We couldn't load this product</p>
            <p className="mb-6 mt-2 text-sm text-charcoal/60">Please try again, or open its page.</p>
            <Link to={`/product/${slug}`} onClick={onClose} className="btn-primary">View product</Link>
          </div>
        ) : !product ? (
          <>
            <div className="h-72 animate-pulse bg-sand-light md:h-full" />
            <div className="space-y-4 p-8">
              <div className="h-8 w-2/3 animate-pulse bg-sand-light" />
              <div className="h-5 w-1/3 animate-pulse bg-sand-light" />
              <div className="h-16 w-full animate-pulse bg-sand-light" />
            </div>
          </>
        ) : (
          <>
            {/* photos of this colour, scroll for more */}
            <div key={color} className="h-72 overflow-y-auto bg-sand-light md:h-full">
              {images.map((img, i) => (
                <img
                  key={img.id ?? img.url}
                  src={cdn(img.url, 900)}
                  alt={i === 0 ? `${product.name}${color ? ` in ${color}` : ""}` : ""}
                  draggable={false}
                  className="block w-full"
                />
              ))}
            </div>

            <div className="flex flex-col overflow-y-auto p-6 sm:p-8 md:h-full">
              <h2 className="pr-10 font-display text-2xl leading-snug sm:text-3xl">{product.name}</h2>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="text-lg font-medium">{formatPrice(unit)}</span>
                {onSale && <span className="text-charcoal/40 line-through">{formatPrice(compare)}</span>}
                {onSale && (
                  <span className="px-2.5 py-1 text-xs font-medium text-white" style={{ background: BADGE_RED }}>
                    -{discount}%
                  </span>
                )}
              </div>
              {onSale && (
                <p className="mt-2 text-xs uppercase tracking-wide" style={{ color: SAVE_RED }}>
                  Save {formatPrice(Math.round(compare - unit))}
                </p>
              )}
              <p className="mt-2 text-[11px] uppercase tracking-wide text-charcoal/60">
                Free shipping over Rs. 10,000 · Cash on delivery available
              </p>

              {colorOptions.length > 1 && (
                <div className="mt-6">
                  <p className="label">Colour: <span className="normal-case tracking-normal text-charcoal">{color}</span></p>
                  <div className="flex flex-wrap gap-2.5">
                    {colorOptions.map(({ name, hex }) => {
                      const bg = swatchColor(name, hex);
                      const isSelected = name === color;
                      const out = !variants.some((v) => v.color === name && v.stock > 0);
                      return (
                        <button
                          key={name} type="button" onClick={() => pickColor(name)}
                          title={out ? `${name} (sold out)` : name}
                          aria-label={`${name}${out ? ", sold out" : ""}`} aria-pressed={isSelected}
                          style={{ backgroundColor: bg }}
                          className={`relative h-9 w-9 overflow-hidden border transition-all duration-200 ${
                            isLight(bg) ? "border-charcoal/30" : "border-transparent"
                          } ${isSelected ? "ring-2 ring-charcoal ring-offset-2" : "hover:scale-105"}`}
                        >
                          {out && (
                            <span className="absolute inset-0 bg-[linear-gradient(to_top_right,transparent_46%,rgba(255,255,255,0.95)_46%,rgba(255,255,255,0.95)_54%,transparent_54%)]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <p className="label">Size</p>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => {
                    const v = variantFor(s, color);
                    const available = v && v.stock > 0;
                    return (
                      <button
                        key={s} type="button" disabled={!available} onClick={() => { setSize(s); setQty(1); }}
                        aria-pressed={size === s}
                        className={`relative h-11 min-w-11 border px-4 text-sm transition ${
                          size === s
                            ? "border-charcoal bg-charcoal text-white"
                            : available
                            ? "border-sand-light bg-white hover:border-charcoal"
                            : "cursor-not-allowed border-sand-light bg-white text-charcoal/30"
                        }`}
                      >
                        {s}
                        {!available && (
                          <span className="absolute inset-0 bg-[linear-gradient(to_top_right,transparent_47%,rgba(23,23,23,0.35)_47%,rgba(23,23,23,0.35)_53%,transparent_53%)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {selected && selected.stock > 0 && selected.stock <= 5 && (
                  <p className="mt-3 text-xs text-red-700">Only {selected.stock} left in this size</p>
                )}
                {colorStock === 0 && <p className="mt-3 text-sm text-red-700">This colour is currently sold out.</p>}
              </div>

              <div className="mt-auto pt-8">
                <div className="flex items-stretch gap-3">
                  <QtySelector value={qty} max={maxQty} onChange={setQty} />
                  <div className="relative z-10 flex-1">
                    <AddToCartButton
                      onAdd={add}
                      disabled={colorStock === 0}
                      label={colorStock === 0 ? "Sold out" : selected ? "Add to cart" : "Select a size"}
                    />
                  </div>
                </div>
                <button
                  type="button" onClick={buyNow} disabled={colorStock === 0}
                  className="mt-3 h-[52px] w-full bg-charcoal text-sm uppercase tracking-widest text-white transition hover:bg-sand hover:text-charcoal disabled:opacity-50"
                >
                  Buy it now
                </button>
                <Link
                  to={detailsHref} onClick={onClose}
                  className="mt-4 block text-center text-xs uppercase tracking-widest text-charcoal/60 underline underline-offset-4 hover:text-charcoal"
                >
                  View full details
                </Link>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}

export default function QuickAddModal() {
  const quick = useUiStore((s) => s.quickAdd);
  const closeQuickAdd = useUiStore((s) => s.closeQuickAdd);

  return (
    <AnimatePresence>
      {quick && (
        <Panel
          key={`${quick.slug}|${quick.color || ""}`}
          slug={quick.slug}
          startColor={quick.color}
          onClose={closeQuickAdd}
        />
      )}
    </AnimatePresence>
  );
}