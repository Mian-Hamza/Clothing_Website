import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { X, Phone, Mail, MapPin, StickyNote } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDate, formatPrice } from "../../utils/format";
import { formatTime } from "../../utils/admin";
import StatusBadge from "../ui/StatusBadge";
import { ConfirmDialog, Skeleton } from "./AdminUI";

// Must match TRANSITIONS in backend/src/controllers/order.controller.js
const TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};
const LABEL = {
  confirmed: "Confirm order",
  processing: "Start processing",
  shipped: "Mark as shipped",
  delivered: "Mark as delivered",
  cancelled: "Cancel order",
  returned: "Mark as returned",
};
const FLOW = ["pending", "confirmed", "processing", "shipped", "delivered"];
const PAYMENT = ["unpaid", "paid", "refunded", "failed"];

export default function OrderDrawer({ id, onClose, onChanged }) {
  const [state, setState] = useState({ order: null, customer: null });
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // "cancelled" | "returned" | null

  useEffect(() => {
    if (!id) return;
    let ignore = false;
    setState({ order: null, customer: null });
    api
      .get(`/admin/orders/${id}`)
      .then(({ data }) => !ignore && setState(data))
      .catch((err) => {
        if (ignore) return;
        toast.error(getErrorMessage(err, "Could not load the order"));
        onClose();
      });
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const update = async (body) => {
    setBusy(true);
    try {
      const { data } = await api.patch(`/admin/orders/${id}/status`, body);
      setState((s) => ({ ...s, order: data.order }));
      onChanged?.();
      toast.success("Order updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Update failed"), { duration: 5000 });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const { order, customer } = state;
  const stepIndex = order ? FLOW.indexOf(order.status) : -1;
  const next = order ? TRANSITIONS[order.status] : [];

  return (
    <>
      <AnimatePresence>
        {id && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-charcoal/50" onClick={onClose}
            />
            <motion.aside
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed right-0 top-0 z-40 flex h-full w-full max-w-xl flex-col bg-beige shadow-soft"
            >
              <div className="flex items-center justify-between border-b border-sand-light bg-white px-6 py-5">
                <div>
                  <h2 className="font-display text-2xl">{order ? order.order_number : "Order"}</h2>
                  {order && <p className="text-xs text-charcoal/60">{formatDate(order.created_at)} at {formatTime(order.created_at)}</p>}
                </div>
                <button onClick={onClose} aria-label="Close"><X size={22} /></button>
              </div>

              {!order ? (
                <div className="space-y-4 p-6">
                  <Skeleton className="h-6 w-40" /><Skeleton className="h-24 w-full" /><Skeleton className="h-40 w-full" />
                </div>
              ) : (
                <div className="flex-1 space-y-6 overflow-y-auto p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={order.status} />
                    <StatusBadge status={order.payment_status} />
                    <span className="text-xs uppercase tracking-widest text-charcoal/50">{order.payment_method}</span>
                  </div>

                  {stepIndex !== -1 && (
                    <ol className="grid grid-cols-5 gap-1 text-center">
                      {FLOW.map((s, i) => (
                        <li key={s}>
                          <div className={`h-1 transition-colors ${i <= stepIndex ? "bg-charcoal" : "bg-sand-light"}`} />
                          <p className={`mt-2 text-[10px] uppercase tracking-widest ${i <= stepIndex ? "" : "text-charcoal/40"}`}>{s}</p>
                        </li>
                      ))}
                    </ol>
                  )}

                  {/* Actions */}
                  {next.length > 0 && (
                    <div className="flex flex-wrap gap-3">
                      {next.map((s, i) => {
                        const bad = s === "cancelled" || s === "returned";
                        return (
                          <button
                            key={s} disabled={busy}
                            onClick={() => (bad ? setConfirm(s) : update({ status: s }))}
                            className={`px-5 py-2.5 text-xs uppercase tracking-widest transition disabled:opacity-50 ${
                              bad ? "border border-red-700 text-red-700 hover:bg-red-700 hover:text-white"
                              : i === 0 ? "bg-charcoal text-white hover:bg-sand hover:text-charcoal" : "border border-charcoal"
                            }`}
                          >
                            {LABEL[s]}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Customer */}
                  <div className="bg-white p-5 text-sm">
                    <p className="mb-3 text-xs uppercase tracking-widest text-charcoal/50">Customer</p>
                    <p className="font-medium">{order.ship_full_name}</p>
                    <p className="mt-2 flex items-center gap-2 text-charcoal/70"><Phone size={14} /> {order.ship_phone}</p>
                    {customer?.email && <p className="mt-1 flex items-center gap-2 text-charcoal/70"><Mail size={14} /> {customer.email}</p>}
                    <p className="mt-1 flex items-start gap-2 text-charcoal/70">
                      <MapPin size={14} className="mt-0.5 shrink-0" />
                      <span>
                        {order.ship_line1}{order.ship_line2 ? `, ${order.ship_line2}` : ""}, {order.ship_city}
                        {order.ship_state ? `, ${order.ship_state}` : ""}{order.ship_postal_code ? ` ${order.ship_postal_code}` : ""}
                      </span>
                    </p>
                    {order.notes && order.notes !== "[DEMO]" && (
                      <p className="mt-3 flex items-start gap-2 bg-beige p-3 text-charcoal/80">
                        <StickyNote size={14} className="mt-0.5 shrink-0" /> {order.notes}
                      </p>
                    )}
                  </div>

                  {/* Items */}
                  <div className="bg-white p-5">
                    <p className="mb-3 text-xs uppercase tracking-widest text-charcoal/50">Items</p>
                    <ul className="divide-y divide-sand-light">
                      {order.items.map((i) => (
                        <li key={i.id} className="flex gap-3 py-3">
                          {i.image_url ? <img src={i.image_url} alt="" className="h-16 w-12 bg-sand-light object-cover" /> : <div className="h-16 w-12 bg-sand-light" />}
                          <div className="flex-1 text-sm">
                            <p className="font-medium">{i.product_name}</p>
                            <p className="text-xs text-charcoal/60">{i.size} · {i.color} · {formatPrice(i.unit_price)} × {i.quantity}</p>
                          </div>
                          <p className="text-sm">{formatPrice(i.line_total)}</p>
                        </li>
                      ))}
                    </ul>
                    <dl className="mt-3 space-y-1.5 border-t border-sand-light pt-3 text-sm">
                      <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
                      <div className="flex justify-between"><dt>Shipping</dt><dd>{Number(order.shipping_fee) === 0 ? "Free" : formatPrice(order.shipping_fee)}</dd></div>
                      <div className="flex justify-between pt-1 text-base font-medium"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
                    </dl>
                  </div>

                  {/* Payment */}
                  <div className="bg-white p-5 text-sm">
                    <label className="mb-2 block text-xs uppercase tracking-widest text-charcoal/50" htmlFor="pay">Payment status</label>
                    <select
                      id="pay" value={order.payment_status} disabled={busy}
                      onChange={(e) => update({ payment_status: e.target.value })}
                      className="input capitalize"
                    >
                      {PAYMENT.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                    <p className="mt-2 text-xs text-charcoal/50">Cash on delivery orders are marked paid automatically when delivered.</p>
                  </div>
                </div>
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(confirm)} danger busy={busy}
        title={confirm === "cancelled" ? "Cancel this order?" : "Mark as returned?"}
        message="The items go back into stock. This cannot be undone."
        confirmText={confirm === "cancelled" ? "Cancel order" : "Mark returned"}
        onConfirm={() => update({ status: confirm })}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}