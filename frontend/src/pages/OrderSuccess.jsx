import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import api from "../services/api";
import { formatPrice } from "../utils/format";
import Loader from "../components/ui/Loader";

export default function OrderSuccess() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then(({ data }) => setOrder(data.order))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Loader />;

  if (!order) {
    return (
      <section className="container-page py-28 text-center">
        <h1 className="section-title mb-4">Order not found</h1>
        <Link to="/account?tab=orders" className="btn-primary">View my orders</Link>
      </section>
    );
  }

  return (
    <section className="container-page max-w-3xl py-16">
      <div className="text-center">
        <CheckCircle2 size={56} className="mx-auto mb-5 text-sand-dark" />
        <p className="mb-2 text-xs uppercase tracking-luxe text-sand-dark">Thank you</p>
        <h1 className="section-title">Your order is placed</h1>
        <p className="mt-3 text-charcoal/60">
          Order number <span className="font-medium text-charcoal">{order.order_number}</span>. We'll contact
          you on {order.ship_phone} to confirm.
        </p>
      </div>

      <div className="mt-12 bg-white p-6 shadow-soft sm:p-8">
        <ul className="divide-y divide-sand-light">
          {order.items.map((i) => (
            <li key={i.id} className="flex gap-4 py-4">
              <img src={i.image_url} alt={i.product_name} className="h-20 w-16 bg-sand-light object-cover" />
              <div className="flex-1 text-sm">
                <p className="font-display text-lg">{i.product_name}</p>
                <p className="text-charcoal/60">{i.size} · {i.color} · Qty {i.quantity}</p>
              </div>
              <p className="text-sm">{formatPrice(i.line_total)}</p>
            </li>
          ))}
        </ul>

        <dl className="mt-4 space-y-2 border-t border-sand-light pt-4 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          <div className="flex justify-between">
            <dt>Shipping</dt><dd>{Number(order.shipping_fee) === 0 ? "Free" : formatPrice(order.shipping_fee)}</dd>
          </div>
          <div className="flex justify-between pt-2 text-lg"><dt>Total (pay on delivery)</dt><dd className="font-medium">{formatPrice(order.total)}</dd></div>
        </dl>

        <div className="mt-6 border-t border-sand-light pt-5 text-sm text-charcoal/70">
          <p className="mb-1 text-xs uppercase tracking-widest text-charcoal">Delivering to</p>
          <p>{order.ship_full_name}</p>
          <p>{order.ship_line1}{order.ship_line2 ? `, ${order.ship_line2}` : ""}</p>
          <p>{order.ship_city}{order.ship_state ? `, ${order.ship_state}` : ""}</p>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link to="/account?tab=orders" className="btn-primary">Track my order</Link>
        <Link to="/shop" className="btn-outline">Continue shopping</Link>
      </div>
    </section>
  );
}