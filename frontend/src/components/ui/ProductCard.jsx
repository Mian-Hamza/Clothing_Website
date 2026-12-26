import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cdn } from "../../utils/cdn";
import { swatchColor, isLight } from "../../utils/colors";
import { formatPrice } from "../../utils/format";
import Stars from "./Stars";

const FALLBACK = "https://placehold.co/800x1000/E3D5C3/171717?text=Funoon";
const RATIO = "aspect-[2/3]"; // card image shape (width : height)
const MAX_SWATCHES = 5;
const CENTERED = false; // false: name left, swatches right. true: centered text, swatches underneath
const SWIPE_PX = 40;

// Charcoal line arrows with a soft white glow: readable on any photo, no button background
const glow = { filter: "drop-shadow(0 0 3px rgba(255,255,255,.95)) drop-shadow(0 0 8px rgba(255,255,255,.7))" };
const arrowBtn =
  "absolute top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-charcoal transition-all duration-200 focus-visible:opacity-100 md:opacity-0 md:group-hover:opacity-100";

const slide = {
  enter: (d) => ({ x: `${d * 100}%` }),
  center: { x: 0 },
  exit: (d) => ({ x: `${d * -100}%` }),
};

const stop = (e) => e.stopPropagation();

export default function ProductCard({ product }) {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const start = useRef(null);
  const swiped = useRef(false);
  const preloaded = useRef(false);

  const price = Number(product.price);
  const compare = Number(product.compare_at_price || 0);
  const onSale = compare > price;
  const discount = onSale ? Math.round((1 - price / compare) * 100) : 0;
  const soldOut = product.total_stock === 0;

  // photos of this colour (falls back to the single main photo)
  const gallery = product.images?.length ? product.images : [product.image_url || FALLBACK];
  const multiple = gallery.length > 1;
  const current = gallery[Math.min(index, gallery.length - 1)];

  const go = (d) => {
    setDir(d);
    setIndex((i) => (i + d + gallery.length) % gallery.length);
  };

  // load the other photos the first time the card is touched, so flipping is instant
  const preload = () => {
    if (preloaded.current || !multiple) return;
    preloaded.current = true;
    gallery.slice(1).forEach((u) => {
      const img = new Image();
      img.src = cdn(u, 800);
    });
  };

  // colours of this product (a single colour, or "Default", shows no swatches)
  const colors = (product.colors || []).filter((c) => c.name && c.name !== "Default");
  const multi = colors.length > 1;
  const href = (name) => `/product/${product.slug}${multi && name ? `?color=${encodeURIComponent(name)}` : ""}`;

  // keep the current colour visible even when there are many colours
  let shown = colors.slice(0, MAX_SWATCHES);
  if (multi && !shown.some((c) => c.name === product.color)) {
    const cur = colors.find((c) => c.name === product.color);
    if (cur) shown = [...shown.slice(0, MAX_SWATCHES - 1), cur];
  }
  const extra = colors.length - shown.length;

  const label = `${product.name}${multi && product.color ? `, ${product.color}` : ""}`;

  // swipe to change the photo
  const onPointerDown = (e) => {
    preload();
    if (!multiple || (e.pointerType === "mouse" && e.button !== 0)) return;
    start.current = { x: e.clientX, y: e.clientY };
    swiped.current = false;
  };
  const onPointerUp = (e) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true;
      go(dx < 0 ? 1 : -1);
    }
  };

  return (
    <div className="group">
      <div
        data-flat
        onPointerEnter={preload}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
        style={{ touchAction: multiple ? "pan-y" : undefined }}
        className={`relative ${RATIO} select-none overflow-hidden bg-sand-light`}
      >
        <Link
          to={href(product.color)}
          aria-label={label}
          draggable={false}
          onClick={(e) => {
            // a swipe must not open the product
            if (swiped.current) {
              e.preventDefault();
              swiped.current = false;
            }
          }}
          className="absolute inset-0 block"
        >
          <AnimatePresence initial={false} custom={dir}>
            <motion.img
              key={current}
              custom={dir}
              variants={slide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              src={cdn(current, 800)}
              alt={label}
              loading="lazy"
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
          </AnimatePresence>

          <div className="absolute left-3 top-3 z-[1] flex flex-col gap-2">
            {soldOut && (
              <span className="bg-charcoal px-3 py-1 text-[10px] uppercase tracking-widest text-white">Sold out</span>
            )}
            {onSale && !soldOut && (
              <span className="bg-sand px-3 py-1 text-[10px] uppercase tracking-widest text-charcoal">-{discount}%</span>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-0 z-[1] translate-y-full bg-charcoal/90 py-3 text-center text-[11px] uppercase tracking-widest text-white transition duration-300 group-hover:translate-y-0">
            View product
          </div>
        </Link>

        {multiple && (
          <>
            <button
              type="button" aria-label="Previous photo" onClick={() => go(-1)}
              onPointerDown={stop} onPointerUp={stop} style={glow}
              className={`${arrowBtn} left-1 hover:-translate-x-0.5`}
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={1.25} />
            </button>
            <button
              type="button" aria-label="Next photo" onClick={() => go(1)}
              onPointerDown={stop} onPointerUp={stop} style={glow}
              className={`${arrowBtn} right-1 hover:translate-x-0.5`}
            >
              <ArrowRight className="h-5 w-5" strokeWidth={1.25} />
            </button>
          </>
        )}
      </div>

      <div className={`mt-4 ${CENTERED ? "text-center" : "flex items-start justify-between gap-3"}`}>
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-widest text-charcoal/50">{product.category_name}</p>
          <h3 className="mt-1 font-display text-lg leading-snug">
            <Link to={href(product.color)} className="hover:text-sand-dark">{product.name}</Link>
          </h3>
          <p className="mt-1 text-sm">
            <span className="font-medium">{formatPrice(price)}</span>
            {onSale && <span className="ml-2 text-charcoal/40 line-through">{formatPrice(compare)}</span>}
          </p>
          {onSale && (
            <p className="mt-1 text-xs uppercase tracking-wide text-[#6E1515]">
              Save {formatPrice(Math.round(compare - price))}
            </p>
          )}
          {product.rating_count > 0 && (
            <p className={`mt-1.5 flex items-center gap-1.5 text-xs text-charcoal/60 ${CENTERED ? "justify-center" : ""}`}>
              <Stars value={product.rating_avg} size={12} /> ({product.rating_count})
            </p>
          )}
        </div>

        {multi && (
          <ul
            aria-label="Available colours"
            className={`flex flex-wrap items-center gap-1 ${CENTERED ? "mt-3 justify-center" : "shrink-0 justify-end pt-1"}`}
          >
            {shown.map((c) => {
              const bg = swatchColor(c.name, c.hex);
              const active = c.name === product.color;
              return (
                <li key={c.name}>
                  <Link
                    to={href(c.name)}
                    title={c.in_stock ? c.name : `${c.name} (sold out)`}
                    aria-label={`${c.name}${c.in_stock ? "" : ", sold out"}`}
                    aria-current={active ? "true" : undefined}
                    className={`block border p-[2px] transition ${
                      active ? "border-charcoal" : "border-transparent hover:border-charcoal/40"
                    }`}
                  >
                    <span
                      className="relative block h-4 w-4 overflow-hidden"
                      style={{
                        backgroundColor: bg,
                        boxShadow: isLight(bg) ? "inset 0 0 0 1px rgba(23,23,23,0.25)" : undefined,
                      }}
                    >
                      {!c.in_stock && (
                        <span className="absolute inset-0 bg-[linear-gradient(to_top_right,transparent_44%,rgba(255,255,255,0.95)_44%,rgba(255,255,255,0.95)_56%,transparent_56%)]" />
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
            {extra > 0 && <li className="pl-1 text-[11px] text-charcoal/50">+{extra}</li>}
          </ul>
        )}
      </div>
    </div>
  );
}