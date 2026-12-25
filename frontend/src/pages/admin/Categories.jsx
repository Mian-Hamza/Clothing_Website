import { useState } from "react";
import toast from "react-hot-toast";
import { Plus} from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import useApi from "../../hooks/useApi";
import { PageHeader, Skeleton, Toggle, Modal, ConfirmDialog } from "../../components/admin/AdminUI";
import ImageUploader from "../../components/admin/ImageUploader";
import { TrashIcon } from "../../components/ui/TrashButton";
import { playTrash } from "../../utils/sounds";
import EditIcon from "../../components/ui/EditIcon";

const BLANK = { name: "", description: "", images: [] };

export default function Categories() {
  const { data, reload, setData } = useApi("/categories/admin/all");
  const [editing, setEditing] = useState(null); // null | { id?, name, description, images }
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const openNew = () => setEditing({ ...BLANK });
  const openEdit = (c) =>
    setEditing({ id: c.id, name: c.name, description: c.description || "", images: c.image_url ? [{ url: c.image_url }] : [] });

  const save = async (e) => {
    e.preventDefault();
    if (editing.name.trim().length < 2) return toast.error("Please enter a category name");
    setSaving(true);
    const body = { name: editing.name.trim(), description: editing.description, image_url: editing.images[0]?.url || "" };
    try {
      if (editing.id) await api.put(`/categories/${editing.id}`, body);
      else await api.post("/categories", body);
      toast.success(editing.id ? "Category updated" : "Category created");
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save the category"));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c, value) => {
    const apply = (val) => setData((d) => ({ ...d, categories: d.categories.map((x) => (x.id === c.id ? { ...x, is_active: val } : x)) }));
    apply(value);
    try {
      await api.put(`/categories/${c.id}`, { is_active: value });
    } catch (err) {
      apply(!value);
      toast.error(getErrorMessage(err, "Could not update the category"));
    }
  };

  const remove = async () => {
    setDeleteBusy(true);
    try {
      await api.delete(`/categories/${deleting.id}`);
      toast.success("Category deleted");
      playTrash();
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete the category"), { duration: 5000 });
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const categories = data?.categories;

  return (
    <div>
      <PageHeader title="Categories" subtitle="Organise your store. Active categories appear on the home page and in the menu.">
        <button onClick={openNew} className="btn-primary !py-2.5"><Plus size={16} /> Add category</button>
      </PageHeader>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {!categories && Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-56 w-full" />)}
        {categories?.map((c) => (
          <div key={c.id} className="overflow-hidden rounded-2xl bg-white shadow-soft">
            <div className="h-36 bg-sand-light">
              {c.image_url && <img src={c.image_url} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl">{c.name}</h3>
                  <p className="text-xs text-charcoal/50">{c.product_count} product{c.product_count === 1 ? "" : "s"} · /{c.slug}</p>
                </div>
                <Toggle label="Active" checked={c.is_active} onChange={(v) => toggleActive(c, v)} />
              </div>
              {c.description && <p className="mt-3 line-clamp-2 text-sm text-charcoal/60">{c.description}</p>}
              <div className="mt-4 flex gap-2">
                <button
  onClick={() => openEdit(c)}
  className="edit-btn flex items-center gap-2 border border-charcoal px-4 py-2 text-xs uppercase tracking-widest hover:bg-charcoal hover:text-white"
>
  <EditIcon size={14} /> Edit
</button>
                <button
  onClick={() => setDeleting(c)}
  className="trash-btn flex items-center gap-2 rounded-full px-3 py-2 text-xs uppercase tracking-widest text-charcoal/60 transition-colors duration-200 hover:bg-red-50 hover:text-red-600"
>
  <TrashIcon size={14} /> Delete
</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? "Edit category" : "New category"}>
        {editing && (
          <form onSubmit={save} className="space-y-5">
            <div>
              <label className="label">Name</label>
              <input className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} autoFocus />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </div>
            <div>
              <label className="label">Image</label>
              <ImageUploader max={1} value={editing.images} onChange={(images) => setEditing({ ...editing, images })} />
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" className="btn-outline !py-2.5" onClick={() => setEditing(null)}>Cancel</button>
              <button disabled={saving} className="btn-primary !py-2.5 disabled:opacity-60">{saving ? "Saving..." : "Save"}</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)} danger busy={deleteBusy}
        title="Delete this category?"
        message={`"${deleting?.name}" will be deleted. Categories that still contain products can't be deleted: move those products first.`}
        confirmText="Delete" onConfirm={remove} onCancel={() => setDeleting(null)}
      />
    </div>
  );
}