import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useCartStore, selectCartSubtotal } from "../../store/cartStore";
import { useUiStore } from "../../store/uiStore";
import { formatPrice } from "../../utils/format";
import { FREE_SHIPPING_ABOVE } from "../../utils/constants";

export default function CartDrawer() {
  const { cartOpen, closeCart } = useUiStore();
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotal = useCartStore(selectCartSubtotal);

  // Lock page scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = cartOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [cartOpen]);

  const remaining = FREE_SHIPPING_ABOVE - subtotal;
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_ABOVE) * 100);

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-charcoal/60"
            onClick={closeCart}
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-beige shadow-soft"
          >
            <div className="flex items-center justify-between border-b border-sand-light px-6 py-5">
              <h2 className="font-display text-2xl">Your Cart</h2>
              <button onClick={closeCart} aria-label="Close cart"><X size={22} /></button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <ShoppingBag size={44} className="text-sand" />
                <p className="font-display text-xl">Your cart is empty</p>
                <p className="text-sm text-charcoal/60">Discover something you'll love.</p>
                <Link to="/shop" onClick={closeCart} className="btn-primary mt-2">Start shopping</Link>
              </div>
            ) : (
              <>
                {/* Free shipping progress */}
                <div className="px-6 pt-5">
                  <p className="text-xs text-charcoal/70 mb-2">
                    {remaining > 0
                      ? `Add ${formatPrice(remaining)} more for free shipping`
                      : "You've unlocked free shipping 🎉"}
                  </p>
                  <div className="h-1 bg-sand-light">
                    <div className="h-1 bg-sand-dark transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                <ul className="flex-1 divide-y divide-sand-light overflow-y-auto px-6 py-2">
                  {items.map((item) => (
                    <li key={item.variantId} className="flex gap-4 py-5">
                      <Link to={`/product/${item.slug}`} onClick={closeCart} className="h-28 w-22 shrink-0">
                        <img src={item.image} alt={item.name} className="h-28 w-[88px] object-cover bg-sand-light" />
                      </Link>
                      <div className="flex flex-1 flex-col">
                        <div className="flex justify-between gap-2">
                          <Link to={`/product/${item.slug}`} onClick={closeCart} className="font-display text-lg leading-tight">
                            {item.name}
                          </Link>
                          <button onClick={() => removeItem(item.variantId)} aria-label="Remove item" className="text-charcoal/40 hover:text-charcoal">
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <p className="mt-1 text-xs text-charcoal/60">{item.size} · {item.color}</p>

                        <div className="mt-auto flex items-center justify-between">
                          <div className="flex items-center border border-sand-light bg-white">
                            <button
                              className="p-2 disabled:opacity-30"
                              disabled={item.quantity <= 1}
                              onClick={() => updateQty(item.variantId, item.quantity - 1)}
                              aria-label="Decrease quantity"
                            >
                              <Minus size={14} />
                            </button>
                            <span className="w-8 text-center text-sm">{item.quantity}</span>
                            <button
                              className="p-2 disabled:opacity-30"
                              disabled={item.quantity >= Math.min(item.stock, 10)}
                              onClick={() => updateQty(item.variantId, item.quantity + 1)}
                              aria-label="Increase quantity"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                          <p className="text-sm font-medium">{formatPrice(item.price * item.quantity)}</p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-sand-light bg-white px-6 py-5">
                  <div className="mb-1 flex justify-between">
                    <span className="text-sm uppercase tracking-widest">Subtotal</span>
                    <span className="font-medium">{formatPrice(subtotal)}</span>
                  </div>
                  <p className="mb-4 text-xs text-charcoal/50">Shipping is calculated at checkout.</p>
                  <div className="grid gap-3">
                    <Link to="/checkout" onClick={closeCart} className="btn-primary">Checkout</Link>
                    <Link to="/cart" onClick={closeCart} className="btn-outline">View cart</Link>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}