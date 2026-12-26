
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Save } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import Loader from "../../components/ui/Loader";
import { Card, Toggle } from "../../components/admin/AdminUI";
import ImageUploader from "../../components/admin/ImageUploader";
import VariantsEditor from "../../components/admin/VariantsEditor";
import SizeChartEditor from "../../components/admin/SizeChartEditor";
import { guessColor } from "../../utils/colors";

const EMPTY = {
  name: "",
  description: "",
  category_id: "",
  price: "",
  compare_at_price: "",
  fabric: "",
  care: "",
  fit_type: "regular",
  garment_category: "upper_body",
  is_active: true,
  is_featured: false,
  tryon_enabled: true,
  images: [],
  variants: [],
  size_chart: [],
};

const CHART_KEYS = [
  "chest_cm",
  "waist_cm",
  "hip_cm",
  "shoulder_cm",
  "sleeve_cm",
  "length_cm",
  "inseam_cm",
];
// Tops don't use these measurements, so they are cleared when a Top is saved
const TOP_HIDDEN = ["waist_cm", "hip_cm", "inseam_cm"];
const str = (v) =>
  v === null || v === undefined ? "" : String(Number(v));

const num = (v) =>
  v === "" || v === null || v === undefined ? null : Number(v);

const fromApi = (p) => ({
  name: p.name,
  description: p.description || "",
  category_id: p.category_id ? String(p.category_id) : "",
  price: str(p.price),
  compare_at_price: p.compare_at_price ? str(p.compare_at_price) : "",
  fabric: p.fabric || "",
  care: p.care || "",
  fit_type: p.fit_type,
  garment_category: p.garment_category,
  is_active: p.is_active,
  is_featured: p.is_featured,
  tryon_enabled: p.tryon_enabled,

  images: p.images.map((i) => ({
    url: i.url,
    color: i.color || "",
  })),

  variants: p.variants.map((v) => ({
    size: v.size,
    color: v.color,
    color_hex: v.color_hex || "",
    stock: String(v.stock),
    price_override:
      v.price_override != null ? str(v.price_override) : "",
  })),

  size_chart: p.size_chart.map((r) => ({
    size_label: r.size_label,
    ...Object.fromEntries(
      CHART_KEYS.map((k) => [k, str(r[k])])
    ),
  })),
});

const toApi = (f) => ({
  name: f.name.trim(),
  description: f.description,
  category_id: f.category_id ? Number(f.category_id) : null,
  price: Number(f.price),
  compare_at_price: num(f.compare_at_price),
  fabric: f.fabric,
  care: f.care,
  fit_type: f.fit_type,
  garment_category: f.garment_category,
  is_active: f.is_active,
  is_featured: f.is_featured,
  tryon_enabled: f.tryon_enabled,

  images: f.images.map((im, i) => ({
    url: im.url,
    color: im.color || null,
    alt_text: f.name.trim(),
    is_primary: i === 0,
  })),

  variants: f.variants.map((v) => ({
    size: v.size.trim(),
    color: v.color.trim() || "Default",
    color_hex: v.color_hex || guessColor(v.color) || null,
    stock: Number(v.stock || 0),
    price_override: num(v.price_override),
  })),

  size_chart: f.size_chart
    .filter((r) => r.size_label.trim())
    .map((r) => ({
      size_label: r.size_label.trim(),
      ...Object.fromEntries(
        CHART_KEYS.map((k) => [
  k,
  f.garment_category === "upper_body" && TOP_HIDDEN.includes(k) ? null : num(r[k]),
])
      ),
    })),
});

const validate = (f) => {
  if (f.name.trim().length < 2)
    return "Please enter the product name";

  if (f.price === "" || !(Number(f.price) >= 0))
    return "Please enter a valid price";

  if (
    f.compare_at_price !== "" &&
    !(Number(f.compare_at_price) >= 0)
  )
    return "Compare-at price is not valid";

  if (f.variants.length === 0)
    return "Add at least one size variant";

  if (f.variants.some((v) => !v.size.trim()))
    return "Every variant needs a size";

  const keys = f.variants.map(
    (v) => `${v.size.trim()}|${v.color.trim() || "Default"}`
  );

  if (new Set(keys).size !== keys.length)
    return "You have two variants with the same size and colour";

  return null;
};

const Field = ({ label, hint, children }) => (
  <div>
    <label className="label">{label}</label>
    {children}
    {hint && (
      <p className="mt-1 text-xs text-charcoal/50">{hint}</p>
    )}
  </div>
);

export default function ProductForm() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/categories/admin/all")
      .then(({ data }) => setCategories(data.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (isNew) {
      setForm(EMPTY);
      setLoading(false);
      return;
    }

    let ignore = false;

    setLoading(true);

    api
      .get(`/admin/products/${id}`)
      .then(({ data }) => {
        if (!ignore) setForm(fromApi(data.product));
      })
      .catch(() => {
        if (ignore) return;
        toast.error("Product not found");
        navigate("/admin/products");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id, isNew, navigate]);

  const field = (key, value) =>
    setForm((f) => ({ ...f, [key]: value }));

  const input = (key) => ({
    value: form[key],
    onChange: (e) => field(key, e.target.value),
  });

  const save = async (e) => {
    e.preventDefault();

    const problem = validate(form);

    if (problem) return toast.error(problem);

    setSaving(true);

    try {
      if (isNew) {
        await api.post("/admin/products", toApi(form));
        toast.success("Product created");
        navigate("/admin/products");
      } else {
        const { data } = await api.put(
          `/admin/products/${id}`,
          toApi(form)
        );

        setForm(fromApi(data.product));
        toast.success("Changes saved");
      }
    } catch (err) {
      toast.error(
        getErrorMessage(err, "Could not save the product"),
        { duration: 5000 }
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <form onSubmit={save}>
      <Link
        to="/admin/products"
        className="mb-4 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-charcoal/60 hover:text-charcoal"
      >
        <ArrowLeft size={14} /> All products
      </Link>

      <h1 className="mb-8 font-display text-3xl">
        {isNew ? "Add product" : "Edit product"}
      </h1>

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <Card title="Basic information">
            <div className="space-y-5">
              <Field label="Name">
                <input
                  {...input("name")}
                  className="input"
                  placeholder="e.g. Classic Linen Shirt"
                />
              </Field>

              <Field label="Description">
                <textarea
                  {...input("description")}
                  rows={5}
                  className="input"
                  placeholder="Describe the fabric, cut and occasion"
                />
              </Field>

              <Field label="Fabric">
                <input
                  {...input("fabric")}
                  className="input"
                  placeholder="e.g. 100% Linen"
                />
              </Field>

              {/* Care instructions */}
              <Field
                label="Care instructions"
                hint="Shown on the product page under “Care”. One instruction per line works well."
              >
                <textarea
                  {...input("care")}
                  rows={4}
                  className="input"
                  placeholder={"Dry clean only\nDo not bleach\nIron on low heat"}
                />
              </Field>
            </div>
          </Card>

          <Card title="Images">
            <ImageUploader
              value={form.images}
              onChange={(v) => field("images", v)}
              colors={[
                ...new Set(
                  form.variants
                    .map((v) => v.color.trim())
                    .filter((c) => c && c !== "Default")
                ),
              ]}
            />
            {new Set(form.variants.map((v) => v.color.trim()).filter((c) => c && c !== "Default")).size > 1 &&
  form.images.some((i) => !i.color) && (
    <p className="mt-3 bg-amber-50 p-3 text-xs text-amber-800">
      This product has several colours. Choose a colour under each photo so every colour card in the shop shows
      its own photo. Photos set to “All colours” appear for every colour.
    </p>
  )}
          </Card>

          <Card title="Sizes, colours and stock">
            <VariantsEditor
              variants={form.variants}
              onChange={(v) => field("variants", v)}
            />
          </Card>

          <Card
            title="Size chart"
            subtitle="Used by the AI Size Advisor"
          >
            <SizeChartEditor
              rows={form.size_chart}
              garment={form.garment_category}
              onChange={(v) => field("size_chart", v)}
              variantSizes={[
                ...new Set(
                  form.variants.map((v) => v.size.trim())
                ),
              ]}
            />
          </Card>
        </div>

        <div className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <Card title="Visibility">
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p>Active</p>
                  <p className="text-xs text-charcoal/50">
                    Shown in your store
                  </p>
                </div>

                <Toggle
                  label="Active"
                  checked={form.is_active}
                  onChange={(v) => field("is_active", v)}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p>Featured</p>
                  <p className="text-xs text-charcoal/50">
                    Shown on the home page
                  </p>
                </div>

                <Toggle
                  label="Featured"
                  checked={form.is_featured}
                  onChange={(v) => field("is_featured", v)}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p>AI try-on</p>
                  <p className="text-xs text-charcoal/50">
                    Customers can preview it on themselves (tops only)
                  </p>
                </div>

                <Toggle
                  label="AI try-on"
                  checked={form.tryon_enabled}
                  onChange={(v) => field("tryon_enabled", v)}
                />
              </div>
            </div>
          </Card>

          <Card title="Pricing (PKR)">
            <div className="space-y-4">
              <Field label="Price">
                <input
                  type="number"
                  min="0"
                  {...input("price")}
                  className="input"
                />
              </Field>

              <Field
                label="Compare-at price"
                hint="The old price. Shows a sale badge when higher than the price."
              >
                <input
                  type="number"
                  min="0"
                  {...input("compare_at_price")}
                  className="input"
                />
              </Field>
            </div>
          </Card>

          <Card title="Organisation">
            <div className="space-y-4">
              <Field label="Category">
                <select
                  {...input("category_id")}
                  className="input"
                >
                  <option value="">No category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Fit">
                <select
                  {...input("fit_type")}
                  className="input"
                >
                  <option value="slim">Slim</option>
                  <option value="regular">Regular</option>
                  <option value="relaxed">Relaxed</option>
                  <option value="oversized">Oversized</option>
                </select>
              </Field>

              <Field
                label="Garment type"
                hint="AI try-on currently works for tops only."
              >
                <select
                  {...input("garment_category")}
                  className="input"
                >
                  <option value="upper_body">Top</option>
                  <option value="lower_body">Bottom</option>
                  <option value="dress">Dress</option>
                  <option value="accessory">Accessory</option>
                </select>
              </Field>
            </div>
          </Card>
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 mt-8 flex items-center justify-end gap-3 border-t border-sand-light bg-white/90 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <Link
          to="/admin/products"
          className="btn-outline !py-2.5"
        >
          Cancel
        </Link>

        <button
          disabled={saving}
          className="btn-primary !py-2.5 disabled:opacity-60"
        >
          <Save size={16} />
          {saving
            ? "Saving..."
            : isNew
              ? "Create product"
              : "Save changes"}
        </button>
      </div>
    </form>
  );
}
