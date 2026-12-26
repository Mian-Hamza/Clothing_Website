import { Link } from "react-router-dom";
import { cdn } from "../../utils/cdn";
import { swatchColor, isLight } from "../../utils/colors";
import { formatPrice } from "../../utils/format";
import Stars from "./Stars";

const FALLBACK = "https://placehold.co/800x1000/E3D5C3/171717?text=Funoon";
const MAX_SWATCHES = 5;
const CENTERED = false; // false: name left, swatches right (like the reference). true: centered text, swatches underneath

export default function ProductCard({ product }) {
  const price = Number(product.price);
  const compare = Number(product.compare_at_price || 0);
  const onSale = compare > price;
  const discount = onSale ? Math.round((1 - price / compare) * 100) : 0;
  const soldOut = product.total_stock === 0;

  // colours of this product (a single colour, or "Default", shows no swatches)
  const colors = (product.colors || []).filter((c) => c.name && c.name !== "Default");
  const multi = colors.length > 1;
  const href = (name) => `/product/${product.slug}${multi && name ? `?color=${encodeURIComponent(name)}` : ""}`;

  // keep the current colour visible even when there are many colours
  let shown = colors.slice(0, MAX_SWATCHES);
  if (multi && !shown.some((c) => c.name === product.color)) {
    const current = colors.find((c) => c.name === product.color);
    if (current) shown = [...shown.slice(0, MAX_SWATCHES - 1), current];
  }
  const extra = colors.length - shown.length;

  const label = `${product.name}${multi && product.color ? `, ${product.color}` : ""}`;

  return (
    <div className="group">
      <Link to={href(product.color)} aria-label={label} className="relative block aspect-[4/5] overflow-hidden bg-sand-light">
        <img
          src={cdn(product.image_url, 800) || FALLBACK}
          alt={label}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
        {product.hover_image_url && (
          <img
            src={cdn(product.hover_image_url, 800)}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100"
          />
        )}

        <div className="absolute left-3 top-3 flex flex-col gap-2">
          {soldOut && (
            <span className="bg-charcoal px-3 py-1 text-[10px] uppercase tracking-widest text-white">Sold out</span>
          )}
          {onSale && !soldOut && (
            <span className="bg-sand px-3 py-1 text-[10px] uppercase tracking-widest text-charcoal">-{discount}%</span>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-charcoal/90 py-3 text-center text-[11px] uppercase tracking-widest text-white transition duration-300 group-hover:translate-y-0">
          View product
        </div>
      </Link>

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