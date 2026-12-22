import { Link } from "react-router-dom";
import { ShoppingBag } from "lucide-react";
import TrashButton from "../components/ui/TrashButton";
import {
  useCartStore,
  selectCartSubtotal,
  selectCartShipping,
} from "../store/cartStore";
import { formatPrice } from "../utils/format";
import { FREE_SHIPPING_ABOVE, MAX_QTY_PER_ITEM } from "../utils/constants";
import QtySelector from "../components/ui/QtySelector";
import { cdn } from "../utils/cdn";
import useFreshCartImages from "../hooks/useFreshCartImages";


const FALLBACK_IMAGE = "https://placehold.co/400x500/E3D5C3/171717?text=Funoon";

export default function Cart() {
  const items = useCartStore((s) => s.items);
  useFreshCartImages(true);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotal = useCartStore(selectCartSubtotal);
  const shipping = useCartStore(selectCartShipping);

  if (items.length === 0) {
    return (
      <section className="container-page py-28 text-center">
        <ShoppingBag size={52} className="mx-auto mb-5 text-sand" />
        <h1 className="section-title mb-3">Your cart is empty</h1>
        <p className="mb-8 text-charcoal/60">Looks like you haven't added anything yet.</p>
        <Link to="/shop" className="btn-primary">Continue shopping</Link>
      </section>
    );
  }

  const remaining = FREE_SHIPPING_ABOVE - subtotal;

  return (
    <section className="container-page py-12">
      <h1 className="section-title mb-10">Shopping cart</h1>

      <div className="grid gap-12 lg:grid-cols-[1fr_380px]">
        <ul className="divide-y divide-sand-light border-y border-sand-light">
          {items.map((item) => (
            <li key={item.variantId} className="flex gap-5 py-6">
              <Link to={`/product/${item.slug}`} className="shrink-0">
                <img src={cdn(item.image, 240)} alt={item.name} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK_IMAGE; }} className="h-36 w-28 bg-sand-light object-cover" />
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-4">
                  <div>
                    <Link to={`/product/${item.slug}`} className="font-display text-xl leading-tight">{item.name}</Link>
                    <p className="mt-1 text-sm text-charcoal/60">Size {item.size} · {item.color}</p>
                    <p className="mt-1 text-sm">{formatPrice(item.price)}</p>
                  </div>
                  <TrashButton
                    onClick={() => removeItem(item.variantId)}
                    label={`Remove ${item.name}`}
                    className="self-start"
                  />
                </div>
                <div className="mt-auto flex items-end justify-between pt-4">
                  <QtySelector
                    value={item.quantity}
                    max={Math.min(item.stock, MAX_QTY_PER_ITEM)}
                    onChange={(q) => updateQty(item.variantId, q)}
                  />
                  <p className="font-medium">{formatPrice(item.price * item.quantity)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* Summary */}
        <aside className="h-fit bg-white p-6 shadow-soft">
          <h2 className="mb-6 font-display text-2xl">Order summary</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div className="flex justify-between">
              <dt>Shipping</dt>
              <dd>{shipping === 0 ? "Free" : formatPrice(shipping)}</dd>
            </div>
          </dl>
          {remaining > 0 && (
            <p className="mt-4 bg-beige p-3 text-xs text-charcoal/70">
              Add {formatPrice(remaining)} more to get free shipping.
            </p>
          )}
          <div className="mt-6 flex justify-between border-t border-sand-light pt-4 text-lg">
            <span>Total</span>
            <span className="font-medium">{formatPrice(subtotal + shipping)}</span>
          </div>
          <Link to="/checkout" className="btn-primary mt-6 w-full">Proceed to checkout</Link>
          <Link to="/shop" className="mt-3 block text-center text-xs uppercase tracking-widest text-charcoal/60 hover:text-charcoal">
            Continue shopping
          </Link>
        </aside>
      </div>
    </section>
  );
}