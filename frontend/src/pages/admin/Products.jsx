import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Plus, Search, ExternalLink } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import useApi from "../../hooks/useApi";
import useDebounce from "../../hooks/useDebounce";
import { formatPrice } from "../../utils/format";
import { PageHeader, Skeleton, Toggle, ConfirmDialog } from "../../components/admin/AdminUI";
import Pagination from "../../components/ui/Pagination";
import TrashButton from "../../components/ui/TrashButton";
import { playTrash } from "../../utils/sounds";
import EditIcon from "../../components/ui/EditIcon";
import { cdn } from "../../utils/cdn";

export default function AdminProducts() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page")) || 1;
  const status = params.get("status") || "";
  const categoryId = params.get("category_id") || "";

  const [search, setSearch] = useState("");
  const q = useDebounce(search.trim(), 350);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [savingId, setSavingId] = useState(null);

  const list = useApi("/admin/products", { search: q, status, category_id: categoryId, page, limit: 15 });
  const cats = useApi("/categories/admin/all");

  const patch = (changes) =>
    setParams((prev) => {
      const n = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(changes)) (v ? n.set(k, v) : n.delete(k));
      return n;
    });

  // Optimistic toggle: updates instantly, rolls back if the server refuses
  const toggle = async (product, field, value) => {
    const update = (val) =>
      list.setData((d) => ({ ...d, products: d.products.map((p) => (p.id === product.id ? { ...p, [field]: val } : p)) }));
    update(value);
    setSavingId(product.id);
    try {
      await api.put(`/admin/products/${product.id}`, { [field]: value });
    } catch (err) {
      update(!value);
      toast.error(getErrorMessage(err, "Could not update product"));
    } finally {
      setSavingId(null);
    }
  };

  const confirmDelete = async () => {
    setDeleteBusy(true);
    try {
      await api.delete(`/admin/products/${deleting.id}`);
      toast.success("Product deleted");
      playTrash();
      setDeleting(null);
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete product"));
    } finally {
      setDeleteBusy(false);
    }
  };

  const products = list.data?.products;
  const pagination = list.data?.pagination;

  return (
    <div>
      <PageHeader title="Products" subtitle="Add, edit and manage your articles.">
        <Link to="/admin/products/new" className="btn-primary !py-2.5"><Plus size={16} /> Add product</Link>
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); patch({ page: "" }); }}
            placeholder="Search products" className="input !w-64 !pl-9" />
        </div>
        <select value={categoryId} onChange={(e) => patch({ category_id: e.target.value, page: "" })} className="input !w-48">
          <option value="">All categories</option>
          {cats.data?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={status} onChange={(e) => patch({ status: e.target.value, page: "" })} className="input !w-40">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Hidden</option>
        </select>
      </div>

      {list.error && <p className="mb-4 bg-red-50 p-4 text-sm text-red-800">{list.error}</p>}

      <div className={`overflow-x-auto rounded-2xl bg-white shadow-soft transition-opacity duration-300 ${list.refreshing && !list.loading ? "opacity-60" : ""}`}>
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-charcoal text-xs uppercase tracking-widest text-white">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-center">Active</th>
              <th className="px-4 py-3 text-center">Featured</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {!products && Array.from({ length: 8 }).map((_, i) => (
              <tr key={i} className="border-b border-sand-light"><td colSpan={7} className="px-4 py-4"><Skeleton className="h-10 w-full" /></td></tr>
            ))}
            {products?.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-16 text-center text-charcoal/50">No products found</td></tr>
            )}
            {products?.map((p) => (
              <tr key={p.id} className="border-b border-sand-light transition hover:bg-beige/60">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {p.image_url ? <img src={cdn(p.image_url, 160)} alt="" className="h-14 w-11 bg-sand-light object-cover" /> : <div className="h-14 w-11 bg-sand-light" />}
                    <div>
                      <Link to={`/admin/products/${p.id}`} className="font-medium hover:text-sand-dark">{p.name}</Link>
                      <p className="text-xs text-charcoal/50">/{p.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">{p.category_name || "—"}</td>
                <td className="px-4 py-3">
                  {formatPrice(p.price)}
                  {Number(p.compare_at_price) > Number(p.price) && <span className="ml-2 text-xs text-charcoal/40 line-through">{formatPrice(p.compare_at_price)}</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={p.total_stock === 0 ? "text-red-700" : p.total_stock <= 10 ? "text-amber-700" : ""}>
                    {p.total_stock === 0 ? "Out of stock" : p.total_stock}
                  </span>
                </td>
                <td className="px-4 py-3"><div className="flex justify-center"><Toggle label="Active" checked={p.is_active} disabled={savingId === p.id} onChange={(v) => toggle(p, "is_active", v)} /></div></td>
                <td className="px-4 py-3"><div className="flex justify-center"><Toggle label="Featured" checked={p.is_featured} disabled={savingId === p.id} onChange={(v) => toggle(p, "is_featured", v)} /></div></td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <Link to={`/product/${p.slug}`} target="_blank" aria-label="View in store" className="p-2 text-charcoal/50 hover:text-charcoal"><ExternalLink size={16} /></Link>
                    <Link
  to={`/admin/products/${p.id}`}
  aria-label={`Edit ${p.name}`}
  title="Edit"
  className="edit-btn flex h-9 w-9 items-center justify-center rounded-full text-charcoal/50 transition-colors duration-200 hover:bg-sand-light hover:text-charcoal"
>
  <EditIcon size={16} />
</Link>
                    <TrashButton sound={false} size={16} label={`Delete ${p.name}`} onClick={() => setDeleting(p)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && <Pagination page={pagination.page} pages={pagination.pages} onChange={(n) => patch({ page: String(n) })} />}

      <ConfirmDialog
        open={Boolean(deleting)} danger busy={deleteBusy}
        title="Delete this product?"
        message={`"${deleting?.name}" will be removed from your store. Past orders keep their details. If you only want to hide it, switch Active off instead.`}
        confirmText="Delete" onConfirm={confirmDelete} onCancel={() => setDeleting(null)}
      />
    </div>
  );
}