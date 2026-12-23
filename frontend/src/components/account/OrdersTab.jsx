
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Package, Star } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDate, formatPrice } from "../../utils/format";
import StatusBadge from "../ui/StatusBadge";
import Loader from "../ui/Loader";

const FLOW = ["pending", "confirmed", "processing", "shipped", "delivered"];

function OrderDetail({ id, onBack, onChanged }) {
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.order))
      .catch(() => onBack());

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const cancel = async () => {
    if (!window.confirm("Cancel this order?")) return;

    setBusy(true);

    try {
      const { data } = await api.put(`/orders/${id}/cancel`);
      setOrder(data.order);
      onChanged();
      toast.success("Order cancelled");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not cancel order"));
    } finally {
      setBusy(false);
    }
  };

  if (!order) return <Loader />;

  const stepIndex = FLOW.indexOf(order.status);

  return (
    <div>
      <button
        onClick={onBack}
        className="mb-6 flex items-center gap-2 text-xs uppercase tracking-widest text-charcoal/60 hover:text-charcoal"
      >
        <ArrowLeft size={14} /> All orders
      </button>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl">{order.order_number}</h2>
          <p className="text-sm text-charcoal/60">
            Placed on {formatDate(order.created_at)}
          </p>
        </div>

        <div className="flex gap-2">
          <StatusBadge status={order.status} />
          <StatusBadge status={order.payment_status} />
        </div>
      </div>

      {/* Progress tracker */}
      {stepIndex !== -1 && (
        <ol className="my-8 grid grid-cols-5 gap-1 text-center">
          {FLOW.map((s, i) => (
            <li key={s}>
              <div
                className={`h-1 ${
                  i <= stepIndex ? "bg-charcoal" : "bg-sand-light"
                }`}
              />
              <p
                className={`mt-2 text-[10px] uppercase tracking-widest sm:text-xs ${
                  i <= stepIndex ? "text-charcoal" : "text-charcoal/40"
                }`}
              >
                {s}
              </p>
            </li>
          ))}
        </ol>
      )}

      <ul className="divide-y divide-sand-light border-y border-sand-light">
        {order.items.map((i) => (
          <li key={i.id} className="flex gap-4 py-4">
            <img
              src={i.image_url}
              alt={i.product_name}
              className="h-20 w-16 bg-sand-light object-cover"
            />

            <div className="flex-1 text-sm">
              <p className="font-display text-lg">{i.product_name}</p>

              <p className="text-charcoal/60">
                {i.size} · {i.color} · Qty {i.quantity}
              </p>

              {/* Write a review link for delivered products */}
              {order.status === "delivered" && i.product_slug && (
                <Link
                  to={`/product/${i.product_slug}?review=1#reviews`}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-sand-dark underline underline-offset-4 hover:text-charcoal"
                >
                  <Star size={13} /> Write a review
                </Link>
              )}
            </div>

            <p className="text-sm">{formatPrice(i.line_total)}</p>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-8 sm:grid-cols-2">
        <div className="text-sm text-charcoal/70">
          <p className="mb-1 text-xs uppercase tracking-widest text-charcoal">
            Delivery address
          </p>

          <p>
            {order.ship_full_name} · {order.ship_phone}
          </p>

          <p>
            {order.ship_line1}
            {order.ship_line2 ? `, ${order.ship_line2}` : ""}
          </p>

          <p>
            {order.ship_city}
            {order.ship_state ? `, ${order.ship_state}` : ""}
          </p>
        </div>

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatPrice(order.subtotal)}</dd>
          </div>

          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd>
              {Number(order.shipping_fee) === 0
                ? "Free"
                : formatPrice(order.shipping_fee)}
            </dd>
          </div>

          <div className="flex justify-between border-t border-sand-light pt-2 text-base font-medium">
            <dt>Total</dt>
            <dd>{formatPrice(order.total)}</dd>
          </div>
        </dl>
      </div>

      {order.status === "pending" && (
        <button
          onClick={cancel}
          disabled={busy}
          className="btn-outline mt-8 disabled:opacity-60"
        >
          {busy ? "Cancelling..." : "Cancel order"}
        </button>
      )}
    </div>
  );
}

export default function OrdersTab() {
  const [orders, setOrders] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const load = useCallback(() => {
    api.get("/orders/my")
      .then(({ data }) => setOrders(data.orders))
      .catch(() => setOrders([]));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (selectedId) {
    return (
      <OrderDetail
        id={selectedId}
        onBack={() => setSelectedId(null)}
        onChanged={load}
      />
    );
  }

  if (!orders) return <Loader />;

  if (orders.length === 0) {
    return (
      <div className="py-12 text-center">
        <Package size={44} className="mx-auto mb-4 text-sand" />

        <p className="font-display text-2xl">No orders yet</p>

        <p className="mb-6 mt-2 text-sm text-charcoal/60">
          When you place an order, it will appear here.
        </p>

        <Link to="/shop" className="btn-primary">
          Start shopping
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 className="mb-6 font-display text-2xl">My orders</h2>

      <ul className="divide-y divide-sand-light border-y border-sand-light">
        {orders.map((o) => (
          <li key={o.id}>
            <button
              onClick={() => setSelectedId(o.id)}
              className="flex w-full items-center gap-4 py-4 text-left transition hover:bg-beige"
            >
              <img
                src={o.image_url}
                alt=""
                className="h-20 w-16 bg-sand-light object-cover"
              />

              <div className="flex-1">
                <p className="font-medium">{o.order_number}</p>

                <p className="text-xs text-charcoal/60">
                  {formatDate(o.created_at)} · {o.item_count} item
                  {o.item_count === 1 ? "" : "s"}
                </p>

                <div className="mt-2">
                  <StatusBadge status={o.status} />
                </div>
              </div>

              <p className="text-sm font-medium">{formatPrice(o.total)}</p>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
