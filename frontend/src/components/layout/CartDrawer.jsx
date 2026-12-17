import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { X, Minus, Plus, ShoppingBag, PartyPopper } from "lucide-react";
import { useCartStore, selectCartSubtotal } from "../../store/cartStore";
import { useUiStore } from "../../store/uiStore";
import { formatPrice } from "../../utils/format";
import { FREE_SHIPPING_ABOVE } from "../../utils/constants";
import TrashButton from "../ui/TrashButton";
import { playCelebration } from "../../utils/sounds";
import SoundToggle from "../ui/SoundToggle";

// ---------- party poppers ----------
const COLORS = ["#C6AD91", "#A88F72", "#E3D5C3", "#171717", "#D8C3A5"];

const popper = (x, y, angle) => {
  const base = { origin: { x, y }, angle, colors: COLORS, zIndex: 9999, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 70, spread: 50, startVelocity: 58, gravity: 1.1, ticks: 220 });
  confetti({ ...base, particleCount: 35, spread: 90, startVelocity: 38, decay: 0.88, scalar: 0.8 });
};

// Two poppers from the bottom corners of the drawer, shooting inwards, then a second smaller round
const celebrate = (drawerEl) => {
  playCelebration();
  const r = drawerEl?.getBoundingClientRect();
  const w = window.innerWidth;
  const h = window.innerHeight;
  const left = r ? Math.max(0, r.left) / w : 0.6;
  const right = r ? Math.min(w, r.right) / w : 1;
  const y = r ? Math.min(h, r.bottom) / h : 1;

  popper(left, y, 60);
  popper(right, y, 120);
  setTimeout(() => {
    popper(left, y, 70);
    popper(right, y, 110);
  }, 260);
};

export default function CartDrawer() {
  const { cartOpen, closeCart } = useUiStore();
  const items = useCartStore((s) => s.items);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const subtotal = useCartStore(selectCartSubtotal);

  const drawerRef = useRef(null);
  const unlocked = items.length > 0 && subtotal >= FREE_SHIPPING_ABOVE;
  const wasUnlocked = useRef(unlocked); // starts equal, so no celebration on page load
  const pending = useRef(false);

  // Lock page scroll while the drawer is open
  useEffect(() => {
    document.body.style.overflow = cartOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [cartOpen]);

  // Celebrate when free shipping is newly unlocked. If the drawer is closed at that
  // moment, the celebration waits and plays when the drawer opens.
  useEffect(() => {
    if (unlocked && !wasUnlocked.current) pending.current = true;
    if (!unlocked) pending.current = false;
    wasUnlocked.current = unlocked;

    if (pending.current && cartOpen) {
      const t = setTimeout(() => {
        pending.current = false;
        celebrate(drawerRef.current);
      }, 380);
      return () => clearTimeout(t);
    }
  }, [unlocked, cartOpen]);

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
            className="fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-sm"
            onClick={closeCart}
          />
          <motion.aside
            ref={drawerRef}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-beige shadow-soft"
          >
            <div className="flex items-center justify-between border-b border-sand-light px-6 py-5">
              <h2 className="font-display text-2xl">Your Cart</h2>
              <div className="flex items-center gap-1">
                <SoundToggle />
                <button
                  onClick={closeCart}
                  aria-label="Close cart"
                  className="rounded-full p-1.5 transition hover:rotate-90 hover:bg-sand-light"
                >
                  <X size={22} />
                </button>
              </div>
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
                  <AnimatePresence mode="wait" initial={false}>
                    {unlocked ? (
                      <motion.button
                        key="unlocked"
                        type="button"
                        onClick={() => celebrate(drawerRef.current)}
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0 }}
                        className="mb-2.5 flex w-full items-center gap-2 text-left text-xs"
                        title="Celebrate again"
                      >
                        <motion.span
                          animate={{ rotate: [0, -16, 16, -10, 10, 0] }}
                          transition={{ duration: 0.9, delay: 0.35 }}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-sand/30 text-sand-dark"
                        >
                          <PartyPopper size={16} />
                        </motion.span>
                        <span className="font-medium">You've unlocked free shipping!</span>
                        <span className="ml-auto text-[10px] uppercase tracking-widest text-charcoal/40">Tap to celebrate</span>
                      </motion.button>
                    ) : (
                      <motion.p
                        key="more"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="mb-2.5 text-xs text-charcoal/70"
                      >
                        Add <span className="font-medium text-charcoal">{formatPrice(remaining)}</span> more for free shipping
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <div className="relative h-1.5 overflow-hidden bg-sand-light">
                    <motion.div
                      initial={false}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                      className={`h-full ${unlocked ? "bg-gradient-to-r from-sand to-sand-dark" : "bg-sand-dark"}`}
                    />
                    {unlocked && (
                      <span className="animate-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-white/70 to-transparent" />
                    )}
                  </div>
                </div>

                <ul className="flex-1 divide-y divide-sand-light overflow-y-auto px-6 py-2">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.variantId}
                        layout
                        exit={{ opacity: 0, x: 80 }}
                        transition={{ duration: 0.25 }}
                        className="flex gap-4 py-5"
                      >
                        <Link to={`/product/${item.slug}`} onClick={closeCart} className="shrink-0">
                          <img src={item.image} alt={item.name} className="h-28 w-[88px] bg-sand-light object-cover" />
                        </Link>
                        <div className="flex flex-1 flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <Link to={`/product/${item.slug}`} onClick={closeCart} className="font-display text-lg leading-tight">
                              {item.name}
                            </Link>
                            <TrashButton
                              onClick={() => removeItem(item.variantId)}
                              label={`Remove ${item.name}`}
                              className="-mr-2 -mt-1.5 shrink-0"
                            />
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
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>

                <div className="border-t border-sand-light bg-white px-6 py-5">
                  <div className="mb-1 flex justify-between">
                    <span className="text-sm uppercase tracking-widest">Subtotal</span>
                    <span className="font-medium">{formatPrice(subtotal)}</span>
                  </div>
                  <p className="mb-4 text-xs text-charcoal/50">
                    {unlocked ? "Free shipping applied at checkout." : "Shipping is calculated at checkout."}
                  </p>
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