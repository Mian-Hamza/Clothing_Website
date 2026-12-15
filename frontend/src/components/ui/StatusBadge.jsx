const STYLES = {
  pending: "bg-sand-light text-charcoal",
  confirmed: "bg-sand/50 text-charcoal",
  processing: "bg-sand text-charcoal",
  shipped: "bg-charcoal text-white",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
  returned: "bg-red-100 text-red-800",
  paid: "bg-green-100 text-green-800",
  unpaid: "bg-sand-light text-charcoal",
  refunded: "bg-red-100 text-red-800",
  failed: "bg-red-100 text-red-800",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block px-3 py-1 text-[10px] font-medium uppercase tracking-widest ${
        STYLES[status] || "bg-sand-light text-charcoal"
      }`}
    >
      {status}
    </span>
  );
}