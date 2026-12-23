
import { Link } from "react-router-dom";
import { formatPrice } from "../../utils/format";
import { cdn } from "../../utils/cdn";
import Stars from "./Stars";

const FALLBACK = "https://placehold.co/800x1000/E3D5C3/171717?text=Funoon";

export default function ProductCard({ product }) {
  const price = Number(product.price);
  const compare = Number(product.compare_at_price || 0);
  const onSale = compare > price;
  const discount = onSale
    ? Math.round((1 - price / compare) * 100)
    : 0;

  const soldOut = product.total_stock === 0;

  return (
    <Link to={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-sand-light">
        <img
          src={cdn(product.image_url, 800) || FALLBACK}
          alt={product.name}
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
            <span className="bg-charcoal px-3 py-1 text-[10px] uppercase tracking-widest text-white">
              Sold out
            </span>
          )}

          {onSale && !soldOut && (
            <span className="bg-sand px-3 py-1 text-[10px] uppercase tracking-widest text-charcoal">
              -{discount}%
            </span>
          )}
        </div>

        <div className="absolute inset-x-0 bottom-0 translate-y-full bg-charcoal/90 py-3 text-center text-[11px] uppercase tracking-widest text-white transition duration-300 group-hover:translate-y-0">
          View product
        </div>
      </div>

      <div className="mt-4 text-center">
        <p className="text-[11px] uppercase tracking-widest text-charcoal/50">
          {product.category_name}
        </p>

        <h3 className="mt-1 font-display text-lg leading-snug">
          {product.name}
        </h3>

        <p className="mt-1 text-sm">
          <span className="font-medium">
            {formatPrice(price)}
          </span>

          {onSale && (
            <span className="ml-2 text-charcoal/40 line-through">
              {formatPrice(compare)}
            </span>
          )}
        </p>

        {/* Star rating and review count */}
        {product.rating_count > 0 && (
          <p className="mt-1.5 flex items-center justify-center gap-1.5 text-xs text-charcoal/60">
            <Stars value={product.rating_avg} size={12} />
            ({product.rating_count})
          </p>
        )}
      </div>
    </Link>
  );
}
