import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import toast from "react-hot-toast";
import {
  Banknote, Check, Copy, MapPin, PackageCheck, Phone, PhoneCall, Printer, User, Wallet,
} from "lucide-react";
import api from "../services/api";
import { formatDate, formatPrice } from "../utils/format";
import { formatTime } from "../utils/admin";
import { playSuccess } from "../utils/sounds";
import Loader from "../components/ui/Loader";
import SoundToggle from "../components/ui/SoundToggle";
import { cdn } from "../utils/cdn";

// Animation timeline in seconds. playSuccess() in utils/sounds.js is timed to these.
const CIRCLE_DUR = 0.6;
const TICK_DELAY = 0.55;
const TICK_DUR = 0.35;
const LANDS = TICK_DELAY + TICK_DUR; // 0.9s: the tick completes, the ding sounds, rings and sparkles burst
const GREEN = "#16A34A";

const container = {
  hidden: {},
  show: (intro) => ({ transition: { staggerChildren: 0.1, delayChildren: intro ? 0.6 : 0 } }),
};
const item = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

const PAYMENT_LABEL = { cod: "Cash on delivery", card: "Card", bank_transfer: "Bank transfer" };

// ---------- animated green tick ----------
function SuccessBadge({ play, onReplay }) {
  const fired = useRef(false);

  // Start the sound on the same frame the animation starts (once only)
  useEffect(() => {
    if (!play || fired.current) return;
    fired.current = true;
    playSuccess();
  }, [play]);

  const sparks = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);
  const draw = (delay, duration, ease) => ({
    pathLength: { delay, duration, ease },
    opacity: { delay, duration: 0.01 },
  });

  return (
    <button
      type="button"
      onClick={onReplay}
      aria-label="Order confirmed. Click to replay the animation"
      title="Click to replay"
      className="relative mx-auto block h-32 w-32 rounded-full focus-visible:outline-none"
    >
      {play && (
        <>
          {[0, 0.18].map((d) => (
            <motion.span
              key={d} aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-green-500/50"
              initial={{ scale: 1, opacity: 0 }}
              animate={{ scale: [1, 1.9], opacity: [0.7, 0] }}
              transition={{ delay: LANDS + d, duration: 0.9, ease: "easeOut" }}
            />
          ))}
          {sparks.map((a, i) => (
            <motion.span
              key={i} aria-hidden="true"
              className={`pointer-events-none absolute left-1/2 top-1/2 -ml-1 -mt-1 h-2 w-2 rounded-full ${i % 2 ? "bg-sand" : "bg-green-500"}`}
              initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
              animate={{ x: Math.cos(a) * 84, y: Math.sin(a) * 84, opacity: [0, 1, 0], scale: [0.4, 1, 0.3] }}
              transition={{ delay: LANDS, duration: 0.8, ease: "easeOut" }}
            />
          ))}
        </>
      )}

      {/* soft green disc */}
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-green-50 ring-8 ring-green-100/60"
        initial={play ? { scale: 0.5, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* circle + tick, with a small pop when the tick lands */}
      <motion.div
        className="relative h-full w-full"
        animate={play ? { scale: [1, 1.12, 1] } : undefined}
        transition={{ delay: LANDS - 0.05, duration: 0.45, ease: "easeOut" }}
      >
        <svg viewBox="0 0 120 120" className="h-full w-full" fill="none" aria-hidden="true">
          <g transform="rotate(-90 60 60)">
            <motion.circle
              cx="60" cy="60" r="50" stroke={GREEN} strokeWidth="5" strokeLinecap="round"
              initial={play ? { pathLength: 0, opacity: 0 } : false}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={draw(0, CIRCLE_DUR, "easeInOut")}
            />
          </g>
          <motion.path
            d="M37 62 L53 78 L84 44" stroke={GREEN} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"
            initial={play ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={draw(TICK_DELAY, TICK_DUR, "easeOut")}
          />
        </svg>
      </motion.div>
    </button>
  );
}

// ---------- order number with copy button ----------
function CopyPill({ value }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Couldn't copy. Please select and copy it manually.");
    }
  };

  return (
    <button
      type="button" onClick={copy}
      className="group inline-flex items-center gap-3 rounded-full border border-sand bg-white px-5 py-2.5 text-sm transition hover:border-charcoal"
    >
      <span className="text-xs uppercase tracking-widest text-charcoal/50">Order no.</span>
      <span className="font-medium tracking-wide">{value}</span>
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full transition ${
          copied ? "bg-green-600 text-white" : "bg-beige text-charcoal/60 group-hover:bg-charcoal group-hover:text-white"
        }`}
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
      </span>
    </button>
  );
}

// ---------- page ----------
export default function OrderSuccess() {
  const { id } = useParams();
  const reduce = useReducedMotion();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [run, setRun] = useState(0); // click the tick to replay it

  // The big celebration only happens the first time this order's page is opened
  const storageKey = `funoon_celebrated_${id}`;
  const [firstTime] = useState(() => {
    try {
      return !sessionStorage.getItem(storageKey);
    } catch {
      return true;
    }
  });
  const intro = firstTime && !reduce;

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!order || !firstTime) return;
    try {
      sessionStorage.setItem(storageKey, "1");
    } catch {
      /* ignore */
    }
  }, [order, firstTime, storageKey]);

  if (loading) return <Loader />;

  if (!order) {
    return (
      <section className="container-page py-28 text-center">
        <h1 className="section-title mb-4">Order not found</h1>
        <p className="mb-8 text-charcoal/60">We couldn't find this order. It may belong to a different account.</p>
        <Link to="/account?tab=orders" className="btn-primary">View my orders</Link>
      </section>
    );
  }

  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0);
  const freeShipping = Number(order.shipping_fee) === 0;
  const firstName = order.ship_full_name?.split(" ")[0];
  const play = (intro || run > 0) && !reduce;

  const steps = [
    { icon: PhoneCall, title: "We call you to confirm", text: `Our team will phone you on ${order.ship_phone} to confirm your order and address.` },
    { icon: PackageCheck, title: "We pack and ship", text: "Once confirmed, your order is carefully packed and sent out for delivery." },
    { icon: Wallet, title: "Pay on delivery", text: `Pay ${formatPrice(order.total)} in cash when your parcel arrives.` },
  ];

  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-green-100/60 blur-3xl print:hidden" />

      <div className="container-page relative max-w-5xl py-14 sm:py-20">
        <div className="absolute right-4 top-4 print:hidden sm:right-6">
          <SoundToggle />
        </div>

        {/* Hero */}
        <div className="text-center">
          <SuccessBadge key={run} play={play} onReplay={() => setRun((n) => n + 1)} />

          <motion.div
            variants={container} custom={intro} initial={intro ? "hidden" : false} animate="show"
            className="mt-8"
          >
            <motion.p variants={item} className="text-xs uppercase tracking-luxe text-green-700">
              Thank you{firstName ? `, ${firstName}` : ""}
            </motion.p>
            <motion.h1 variants={item} className="mt-3 font-display text-4xl md:text-6xl">
              Your order is placed
            </motion.h1>
            <motion.div variants={item} className="mt-6 flex justify-center">
              <CopyPill value={order.order_number} />
            </motion.div>
            <motion.p variants={item} className="mx-auto mt-5 max-w-md text-sm text-charcoal/60">
              We'll call you on <span className="font-medium text-charcoal">{order.ship_phone}</span> to confirm
              your order.
            </motion.p>
          </motion.div>
        </div>

        {/* Details */}
        <motion.div
          variants={container} custom={intro} initial={intro ? "hidden" : false} animate="show"
          className="mt-14 grid gap-8 lg:grid-cols-[1.4fr_1fr]"
        >
          {/* Receipt */}
          <motion.div variants={item} className="relative h-fit bg-white p-6 shadow-soft sm:p-8">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">Order summary</h2>
                <p className="mt-1 text-xs text-charcoal/50">
                  {formatDate(order.created_at)} · {formatTime(order.created_at)} · {itemCount} item{itemCount === 1 ? "" : "s"}
                </p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-[11px] uppercase tracking-widest text-green-700">
                <Banknote size={14} /> {PAYMENT_LABEL[order.payment_method] || order.payment_method}
              </span>
            </div>

            <ul className="divide-y divide-sand-light">
              {order.items.map((i) => (
                <li key={i.id} className="flex gap-4 py-4">
                  {i.image_url ? (
                    <img src={cdn(i.image_url, 240)} alt={i.product_name} className="h-24 w-[76px] shrink-0 bg-sand-light object-cover" />
                  ) : (
                    <div className="h-24 w-[76px] shrink-0 bg-sand-light" />
                  )}
                  <div className="flex-1 text-sm">
                    <p className="font-display text-lg leading-tight">{i.product_name}</p>
                    <p className="mt-1 text-charcoal/60">Size {i.size} · {i.color}</p>
                    <p className="mt-1 text-xs text-charcoal/50">{formatPrice(i.unit_price)} × {i.quantity}</p>
                  </div>
                  <p className="text-sm font-medium">{formatPrice(i.line_total)}</p>
                </li>
              ))}
            </ul>

            {/* ticket-style divider */}
            <div className="relative -mx-6 my-6 sm:-mx-8">
              <div className="border-t-2 border-dashed border-sand-light" />
              <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-beige" />
              <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-beige" />
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-charcoal/70">Subtotal</dt>
                <dd>{formatPrice(order.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-charcoal/70">Shipping</dt>
                <dd className={freeShipping ? "font-medium text-green-700" : ""}>
                  {freeShipping ? "Free" : formatPrice(order.shipping_fee)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex items-center justify-between gap-4 rounded-xl bg-beige px-5 py-4">
              <div>
                <p className="text-xs uppercase tracking-widest text-charcoal/60">Total to pay on delivery</p>
                <p className="text-xs text-charcoal/50">Cash when your parcel arrives</p>
              </div>
              <p className="font-display text-3xl">{formatPrice(order.total)}</p>
            </div>
          </motion.div>

          {/* Right column */}
          <div className="space-y-8">
            <motion.div variants={item} className="bg-white p-6 shadow-soft">
              <h2 className="mb-4 font-display text-xl">Delivering to</h2>
              <ul className="space-y-3 text-sm text-charcoal/80">
                <li className="flex items-start gap-3">
                  <User size={16} className="mt-0.5 shrink-0 text-sand-dark" /> {order.ship_full_name}
                </li>
                <li className="flex items-start gap-3">
                  <Phone size={16} className="mt-0.5 shrink-0 text-sand-dark" /> {order.ship_phone}
                </li>
                <li className="flex items-start gap-3">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-sand-dark" />
                  <span>
                    {order.ship_line1}{order.ship_line2 ? `, ${order.ship_line2}` : ""}
                    <br />
                    {order.ship_city}{order.ship_state ? `, ${order.ship_state}` : ""}{order.ship_postal_code ? ` ${order.ship_postal_code}` : ""}
                  </span>
                </li>
              </ul>
              {order.notes && (
                <p className="mt-4 bg-beige p-3 text-xs text-charcoal/70">
                  <span className="uppercase tracking-widest text-charcoal/50">Your note: </span>
                  {order.notes}
                </p>
              )}
            </motion.div>

            <motion.div variants={item} className="bg-white p-6 shadow-soft">
              <h2 className="mb-5 font-display text-xl">What happens next</h2>
              <ol>
                {steps.map(({ icon: Icon, title, text }, idx) => (
                  <li key={title} className={`relative pl-12 ${idx < steps.length - 1 ? "pb-6" : ""}`}>
                    {idx < steps.length - 1 && (
                      <span className="absolute left-[17px] top-9 bottom-0 w-px bg-sand-light" />
                    )}
                    <span className="absolute left-0 top-0 flex h-9 w-9 items-center justify-center rounded-full bg-charcoal text-sand">
                      <Icon size={16} />
                    </span>
                    <p className="text-sm font-medium">{title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-charcoal/60">{text}</p>
                  </li>
                ))}
              </ol>
            </motion.div>
          </div>
        </motion.div>

        {/* Actions */}
        <div className="mt-12 flex flex-wrap items-center justify-center gap-4 print:hidden">
          <Link to="/account?tab=orders" className="btn-primary">Track my order</Link>
          <Link to="/shop" className="btn-outline">Continue shopping</Link>
          <button
            type="button" onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-3 text-xs uppercase tracking-widest text-charcoal/60 transition hover:text-charcoal"
          >
            <Printer size={15} /> Print receipt
          </button>
        </div>
      </div>
    </section>
  );
}