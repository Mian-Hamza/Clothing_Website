import { useRef, useState } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Banknote } from "lucide-react";
import api, { getErrorMessage } from "../services/api";
import { useAuthStore } from "../store/authStore";
import { useCartStore, selectCartSubtotal } from "../store/cartStore";
import { calcShipping } from "../utils/constants";
import { formatPrice } from "../utils/format";

const PROVINCES = [
  "Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan",
  "Islamabad Capital Territory", "Gilgit-Baltistan", "Azad Kashmir",
];
const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;

export default function Checkout() {
  const user = useAuthStore((s) => s.user);
  const items = useCartStore((s) => s.items);
  const clear = useCartStore((s) => s.clear);
  const subtotal = useCartStore(selectCartSubtotal);
  const navigate = useNavigate();
  const placed = useRef(false);

  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    phone: user?.phone || "",
    line1: "",
    line2: "",
    city: "",
    state: "Punjab",
    postal_code: "",
    notes: "",
  });

  // Empty cart -> back to cart (unless we just placed an order)
  if (items.length === 0 && !placed.current) return <Navigate to="/cart" replace />;

  const shippingFee = calcShipping(subtotal);
  const total = subtotal + shippingFee;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.full_name.trim().length < 2) return toast.error("Please enter the recipient's name");
    if (!PHONE_RE.test(form.phone.trim())) return toast.error("Please enter a valid phone number");
    if (form.line1.trim().length < 5) return toast.error("Please enter your full address");
    if (form.city.trim().length < 2) return toast.error("Please enter your city");

    setBusy(true);
    try {
      const { notes, ...shipping } = form;
      const { data } = await api.post("/orders", {
        items: items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
        shipping,
        notes,
      });
      placed.current = true;
      clear();
      navigate(`/order-success/${data.order.id}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not place your order"), { duration: 5000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="container-page py-12">
      <h1 className="section-title mb-10">Checkout</h1>

      <form onSubmit={onSubmit} className="grid gap-12 lg:grid-cols-[1fr_400px]">
        <div className="space-y-10">
          {/* Shipping */}
          <div>
            <h2 className="mb-6 font-display text-2xl">Shipping details</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="full_name">Full name</label>
                <input id="full_name" name="full_name" required value={form.full_name} onChange={onChange} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="phone">Phone</label>
                <input id="phone" name="phone" type="tel" required placeholder="03XX XXXXXXX"
                  value={form.phone} onChange={onChange} className="input" />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="line1">Address</label>
                <input id="line1" name="line1" required placeholder="House / street / area"
                  value={form.line1} onChange={onChange} className="input" />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="line2">Apartment, landmark (optional)</label>
                <input id="line2" name="line2" value={form.line2} onChange={onChange} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="city">City</label>
                <input id="city" name="city" required value={form.city} onChange={onChange} className="input" />
              </div>
              <div>
                <label className="label" htmlFor="state">Province</label>
                <select id="state" name="state" value={form.state} onChange={onChange} className="input">
                  {PROVINCES.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="postal_code">Postal code (optional)</label>
                <input id="postal_code" name="postal_code" value={form.postal_code} onChange={onChange} className="input" />
              </div>
            </div>
          </div>

          {/* Payment */}
          <div>
            <h2 className="mb-6 font-display text-2xl">Payment</h2>
            <div className="flex items-center gap-4 border border-charcoal bg-white p-5">
              <Banknote className="text-sand-dark" />
              <div>
                <p className="text-sm font-medium">Cash on delivery</p>
                <p className="text-xs text-charcoal/60">Pay in cash when your order arrives.</p>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="label" htmlFor="notes">Order notes (optional)</label>
            <textarea id="notes" name="notes" rows={3} maxLength={500} value={form.notes}
              onChange={onChange} className="input" placeholder="Delivery instructions, preferred time..." />
          </div>
        </div>

        {/* Summary */}
        <aside className="h-fit bg-white p-6 shadow-soft lg:sticky lg:top-32">
          <h2 className="mb-6 font-display text-2xl">Your order</h2>
          <ul className="max-h-80 space-y-4 overflow-y-auto pr-1">
            {items.map((i) => (
              <li key={i.variantId} className="flex gap-4">
                <div className="relative shrink-0">
                  <img src={i.image} alt={i.name} className="h-20 w-16 bg-sand-light object-cover" />
                  <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full bg-charcoal text-[10px] text-white">
                    {i.quantity}
                  </span>
                </div>
                <div className="flex-1 text-sm">
                  <p className="font-display text-base leading-tight">{i.name}</p>
                  <p className="text-xs text-charcoal/60">{i.size} · {i.color}</p>
                </div>
                <p className="text-sm">{formatPrice(i.price * i.quantity)}</p>
              </li>
            ))}
          </ul>

          <dl className="mt-6 space-y-3 border-t border-sand-light pt-5 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Shipping</dt><dd>{shippingFee === 0 ? "Free" : formatPrice(shippingFee)}</dd></div>
          </dl>
          <div className="mt-4 flex justify-between border-t border-sand-light pt-4 text-lg">
            <span>Total</span><span className="font-medium">{formatPrice(total)}</span>
          </div>

          <button disabled={busy} className="btn-primary mt-6 w-full disabled:opacity-60">
            {busy ? "Placing order..." : "Place order"}
          </button>
          <p className="mt-3 text-center text-xs text-charcoal/50">
            Prices and stock are confirmed again when you place the order.
          </p>
          <Link to="/cart" className="mt-3 block text-center text-xs uppercase tracking-widest text-charcoal/60 hover:text-charcoal">
            Back to cart
          </Link>
        </aside>
      </form>
    </section>
  );
}