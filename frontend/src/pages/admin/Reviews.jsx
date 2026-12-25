import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ExternalLink, Search } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import useApi from "../../hooks/useApi";
import useDebounce from "../../hooks/useDebounce";
import { formatDate } from "../../utils/format";
import { playTrash } from "../../utils/sounds";
import { PageHeader, Skeleton, Toggle, ConfirmDialog } from "../../components/admin/AdminUI";
import TrashButton from "../../components/ui/TrashButton";
import Stars from "../../components/ui/Stars";
import Pagination from "../../components/ui/Pagination";

export default function AdminReviews() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const status = params.get("status") || "";
  const rating = params.get("rating") || "";

  const [search, setSearch] = useState("");
  const q = useDebounce(search.trim(), 350);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const list = useApi("/admin/reviews", { search: q, status, rating, page, limit: 15 });

  const patch = (changes) =>
    setParams((prev) => {
      const n = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(changes)) (v ? n.set(k, v) : n.delete(k));
      return n;
    });

  const toggle = async (r, hidden) => {
    const apply = (val) =>
      list.setData((d) => ({ ...d, reviews: d.reviews.map((x) => (x.id === r.id ? { ...x, is_hidden: val } : x)) }));
    apply(hidden);
    try {
      await api.patch(`/admin/reviews/${r.id}`, { is_hidden: hidden });
      list.reload();
    } catch (err) {
      apply(!hidden);
      toast.error(getErrorMessage(err, "Could not update the review"));
    }
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      await api.delete(`/admin/reviews/${deleting.id}`);
      playTrash();
      toast.success("Review deleted");
      setDeleting(null);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete the review"));
    } finally {
      setDeleteBusy(false);
    }
  };

  const reviews = list.data?.reviews;
  const stats = list.data?.stats;
  const pagination = list.data?.pagination;

  return (
    <div>
      <PageHeader title="Reviews" subtitle="Customer reviews appear on product pages. Hide or delete any that break your rules.">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
          <input
            value={search} onChange={(e) => { setSearch(e.target.value); patch({ page: "" }); }}
            placeholder="Product, customer or text" className="input !w-64 !pl-9"
          />
        </div>
      </PageHeader>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Total reviews", stats?.total],
          ["Average rating", stats ? `${Number(stats.average).toFixed(1)} / 5` : null],
          ["Hidden", stats?.hidden],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white p-5 shadow-soft">
            <p className="text-xs uppercase tracking-widest text-charcoal/60">{label}</p>
            {value === undefined || value === null ? <Skeleton className="mt-3 h-8 w-20" /> : <p className="mt-2 font-display text-3xl">{value}</p>}
          </div>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap gap-3">
        <select value={status} onChange={(e) => patch({ status: e.target.value, page: "" })} className="input !w-40">
          <option value="">Any status</option>
          <option value="visible">Visible</option>
          <option value="hidden">Hidden</option>
        </select>
        <select value={rating} onChange={(e) => patch({ rating: e.target.value, page: "" })} className="input !w-40">
          <option value="">Any rating</option>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
        </select>
      </div>

      {list.error && <p className="mb-4 bg-red-50 p-4 text-sm text-red-800">{list.error}</p>}

      <div className={`overflow-x-auto rounded-2xl bg-white shadow-soft transition-opacity duration-300 ${list.refreshing && !list.loading ? "opacity-60" : ""}`}>
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-charcoal text-xs uppercase tracking-widest text-white">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Review</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-center">Visible</th>
              <th className="px-4 py-3 text-right">Delete</th>
            </tr>
          </thead>
          <tbody>
            {!reviews && Array.from({ length: 6 }).map((_, i) => (
              <tr key={i} className="border-b border-sand-light"><td colSpan={6} className="px-4 py-4"><Skeleton className="h-10 w-full" /></td></tr>
            ))}
            {reviews?.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-16 text-center text-charcoal/50">No reviews yet</td></tr>
            )}
            {reviews?.map((r) => (
              <tr key={r.id} className={`border-b border-sand-light align-top ${r.is_hidden ? "bg-beige/60" : ""}`}>
                <td className="px-4 py-4">
                  <Link to={`/product/${r.product_slug}#reviews`} target="_blank" className="inline-flex items-center gap-1.5 font-medium hover:text-sand-dark">
                    {r.product_name} <ExternalLink size={13} />
                  </Link>
                </td>
                <td className="px-4 py-4">
                  <p>{r.full_name}</p>
                  <p className="text-xs text-charcoal/50">{r.email}</p>
                </td>
                <td className="max-w-md px-4 py-4">
                  <Stars value={r.rating} size={15} />
                  {r.title && <p className="mt-2 font-medium">{r.title}</p>}
                  {r.body ? <p className="mt-1 line-clamp-3 whitespace-pre-line text-charcoal/70">{r.body}</p> : <p className="mt-1 text-xs text-charcoal/40">Rating only</p>}
                </td>
                <td className="whitespace-nowrap px-4 py-4 text-charcoal/60">{formatDate(r.created_at)}</td>
                <td className="px-4 py-4"><div className="flex justify-center"><Toggle label="Visible" checked={!r.is_hidden} onChange={(v) => toggle(r, !v)} /></div></td>
                <td className="px-4 py-4"><div className="flex justify-end"><TrashButton sound={false} size={16} label="Delete review" onClick={() => setDeleting(r)} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && <Pagination page={pagination.page} pages={pagination.pages} onChange={(n) => patch({ page: String(n) })} />}

      <ConfirmDialog
        open={Boolean(deleting)} danger busy={deleteBusy}
        title="Delete this review?" message="This permanently removes the review. To keep it but stop showing it, switch Visible off instead."
        confirmText="Delete" onConfirm={confirmDelete} onCancel={() => setDeleting(null)}
      />
    </div>
  );
}