
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  ChevronDown,
  Ruler,
  Sparkles,
  X,
  Truck,
} from "lucide-react";

import api from "../services/api";
import { useCartStore } from "../store/cartStore";
import { useUiStore } from "../store/uiStore";
import { useAuthStore } from "../store/authStore";
import { formatPrice } from "../utils/format";
import { sortSizes } from "../utils/sizes";
import { fmtLen } from "../utils/units";
import { useUnitStore } from "../store/unitStore";
import UnitToggle from "../components/ui/UnitToggle";
import { MAX_QTY_PER_ITEM } from "../utils/constants";
import QtySelector from "../components/ui/QtySelector";
import ProductCard from "../components/ui/ProductCard";
import Loader from "../components/ui/Loader";
import SizeAdvisor from "../components/ai/SizeAdvisor";
import TryOn from "../components/ai/TryOn";
import ProductGallery from "../components/ui/ProductGallery";
import Stars from "../components/ui/Stars";
import ProductReviews from "../components/product/ProductReviews";
import { swatchColor, isLight } from "../utils/colors";

const FALLBACK =
  "https://placehold.co/800x1000/E3D5C3/171717?text=Funoon";

const CHART_COLS = [
  ["chest_cm", "Chest"],
  ["waist_cm", "Waist"],
  ["hip_cm", "Hip"],
  ["shoulder_cm", "Shoulder"],
  ["sleeve_cm", "Sleeve"],
  ["length_cm", "Length"],
  ["inseam_cm", "Inseam"],
];

function Accordion({ title, open, onToggle, children }) {
  return (
    <div className="border-b border-sand-light">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between py-4 text-left text-xs uppercase tracking-widest"
      >
        {title}

        <ChevronDown
          size={16}
          className={`transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="pb-5 text-sm leading-relaxed text-charcoal/70">
          {children}
        </div>
      )}
    </div>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();

  const addItem = useCartStore((s) => s.addItem);
  const openCart = useUiStore((s) => s.openCart);
  const user = useAuthStore((s) => s.user);

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [color, setColor] = useState("");
  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);

  const [chartOpen, setChartOpen] = useState(false);
  const unit = useUnitStore((s) => s.unit);

  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [tryOnOpen, setTryOnOpen] = useState(false);
  const [section, setSection] = useState("description");

  // Reviews state
  const [reviews, setReviews] = useState(null);

  // Load product information
  useEffect(() => {
    let ignore = false;

    setLoading(true);
    setNotFound(false);
    setProduct(null);
    setRelated([]);
    setSize("");
    setQty(1);

    api
      .get(`/products/${slug}`)
      .then(({ data }) => {
        if (ignore) return;

        const p = data.product;

        setProduct(p);

        const colors = [
          ...new Set(p.variants.map((v) => v.color)),
        ];

        const inStock = colors.find((c) =>
          p.variants.some(
            (v) => v.color === c && v.stock > 0
          )
        );

        setColor(inStock || colors[0] || "");

        if (p.category_slug) {
          api
            .get("/products", {
              params: {
                category: p.category_slug,
                limit: 5,
              },
            })
            .then(
              (r) =>
                !ignore &&
                setRelated(
                  r.data.products
                    .filter((x) => x.slug !== p.slug)
                    .slice(0, 4)
                )
            )
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (!ignore && err.response?.status === 404) {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [slug]);

  // Load product reviews
  const loadReviews = useCallback(
    () =>
      api
        .get(`/products/${slug}/reviews`, {
          params: { limit: 6 },
        })
        .then(({ data }) => setReviews(data))
        .catch(() => {}),
    [slug]
  );

  useEffect(() => {
    setReviews(null);
    loadReviews();
  }, [loadReviews, user?.id]);

  if (loading) return <Loader />;

  if (notFound || !product) {
    return (
      <section className="container-page py-28 text-center">
        <h1 className="section-title mb-3">
          Product not found
        </h1>

        <p className="mb-8 text-charcoal/60">
          This item may have been removed or is no longer available.
        </p>

        <Link to="/shop" className="btn-primary">
          Back to shop
        </Link>
      </section>
    );
  }

  // ----- derived data -----

  const variants = product.variants;

  const colors = [
    
    ...new Set(variants.map((v) => v.color)),
  ];

  // Build colour options with their hexadecimal values
  const colorOptions = [];

  for (const v of variants) {
    const found = colorOptions.find(
      (c) => c.name === v.color
    );

    if (!found) {
      colorOptions.push({
        name: v.color,
        hex: v.color_hex || null,
      });
    } else if (!found.hex && v.color_hex) {
      found.hex = v.color_hex;
    }
  }

  const sizes = sortSizes([
    ...new Set(variants.map((v) => v.size)),
  ]);

  const variantFor = (s, c) =>
    variants.find(
      (v) => v.size === s && v.color === c
    );

  const selected =
    size && color ? variantFor(size, color) : null;

  const unitPrice = Number(
    selected?.price_override ?? product.price
  );

  const compare = Number(product.compare_at_price || 0);
  const onSale = compare > unitPrice;

  const allImages = product.images.length
    ? product.images
    : [{ url: FALLBACK, alt_text: product.name }];

  const sameColor = (a, b) =>
    String(a || "").trim().toLowerCase() ===
    String(b || "").trim().toLowerCase();

  const colorImages = allImages.filter(
    (i) => i.color && sameColor(i.color, color)
  );

  const sharedImages = allImages.filter(
    (i) => !i.color
  );

  // Photos of the chosen colour first, then shared photos.
  // If none are tagged, show everything.
  const images = colorImages.length
    ? [...colorImages, ...sharedImages]
    : sharedImages.length
      ? sharedImages
      : allImages;

  const maxQty = selected
    ? Math.min(MAX_QTY_PER_ITEM, selected.stock)
    : MAX_QTY_PER_ITEM;

  const colorTotalStock = variants
    .filter((v) => v.color === color)
    .reduce((n, v) => n + v.stock, 0);

  const chartCols = CHART_COLS.filter(([key]) =>
    product.size_chart.some((r) => r[key] != null)
  );

  const pickColor = (c) => {
    setColor(c);

    if (size && !variantFor(size, c)) {
      setSize("");
    }

    setQty(1);
  };

  const pickSize = (s) => {
    setSize(s);
    setQty(1);
  };

  const pickAdvisedSize = (s) => {
    const v = variantFor(s, color);

    if (!v || v.stock === 0) {
      return toast.error(
        `Size ${s} isn't available in ${color}`
      );
    }

    pickSize(s);
    setAdvisorOpen(false);
    toast.success(`Size ${s} selected`);
  };

  const handleAdd = () => {
    if (!selected) {
      return toast.error("Please select a size");
    }

    if (selected.stock === 0) {
      return toast.error("This size is sold out");
    }

    addItem(
      {
        variantId: Number(selected.id),
        productId: Number(product.id),
        slug: product.slug,
        name: product.name,
        image: images[0].url,
        size,
        color,
        price: unitPrice,
        stock: selected.stock,
      },
      qty
    );

    toast.success("Added to cart");
    openCart();
  };

  return (
    <>
      <div className="container-page py-8">
        {/* Breadcrumb */}
        <nav className="mb-8 text-xs uppercase tracking-widest text-charcoal/50">
          <Link to="/" className="hover:text-charcoal">
            Home
          </Link>{" "}
          /{" "}
          <Link to="/shop" className="hover:text-charcoal">
            Shop
          </Link>{" "}
          /{" "}

          {product.category_name && (
            <>
              <Link
                to={`/shop?category=${product.category_slug}`}
                className="hover:text-charcoal"
              >
                {product.category_name}
              </Link>{" "}
              /{" "}
            </>
          )}

          <span className="text-charcoal">
            {product.name}
          </span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          {/* GALLERY */}
          <ProductGallery
            key={`${product.id}-${color}`}
            images={images}
            name={product.name}
          />

          {/* INFO */}
          <div className="lg:sticky lg:top-32 lg:self-start">
            {product.category_name && (
              <p className="text-xs uppercase tracking-luxe text-sand-dark">
                {product.category_name}
              </p>
            )}

            <h1 className="mt-2 font-display text-4xl md:text-5xl">
              {product.name}
            </h1>

            {/* Star rating under the title */}
            {reviews?.summary?.count > 0 && (
              <a
                href="#reviews"
                className="mt-3 inline-flex items-center gap-2 text-sm hover:text-sand-dark"
              >
                <Stars
                  value={reviews.summary.average}
                  size={16}
                />

                <span>
                  {reviews.summary.average.toFixed(1)}
                </span>

                <span className="text-charcoal/50">
                  ({reviews.summary.count} review
                  {reviews.summary.count === 1 ? "" : "s"})
                </span>
              </a>
            )}

            <p className="mt-4 text-2xl">
              {formatPrice(unitPrice)}

              {onSale && (
                <span className="ml-3 text-lg text-charcoal/40 line-through">
                  {formatPrice(compare)}
                </span>
              )}
            </p>

            {/* Colour swatches */}
            {colors.length > 0 &&
              !(colors.length === 1 && colors[0] === "Default") && (
                <div className="mt-8">
                  <p className="label">
                    Colour:{" "}
                    <span className="normal-case tracking-normal text-charcoal">
                      {color}
                    </span>
                  </p>

                  <div className="flex flex-wrap gap-3">
                    {colorOptions.map(({ name, hex }) => {
                      const bg = swatchColor(name, hex);
                      const isSelected = name === color;

                      const out = !variants.some(
                        (v) =>
                          v.color === name && v.stock > 0
                      );

                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => pickColor(name)}
                          title={
                            out
                              ? `${name} (sold out)`
                              : name
                          }
                          aria-label={`${name}${out ? ", sold out" : ""}`}
                          aria-pressed={isSelected}
                          style={{ backgroundColor: bg }}
                          className={`relative h-11 w-11 overflow-hidden border transition-all duration-200 ${
                            isLight(bg)
                              ? "border-charcoal/30"
                              : "border-transparent"
                          } ${
                            isSelected
                              ? "ring-2 ring-charcoal ring-offset-2 ring-offset-beige"
                              : "hover:scale-105"
                          }`}
                        >
                          {out && (
                            <span className="absolute inset-0 bg-[linear-gradient(to_top_right,transparent_46%,rgba(255,255,255,0.95)_46%,rgba(255,255,255,0.95)_54%,transparent_54%)]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

            {/* Size */}
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <p className="label !mb-0">Size</p>

                {product.size_chart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setChartOpen(true)}
                    className="flex items-center gap-1 text-xs uppercase tracking-widest underline underline-offset-4"
                  >
                    <Ruler size={14} /> Size chart
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => {
                  const v = variantFor(s, color);
                  const available = v && v.stock > 0;

                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={!available}
                      onClick={() => pickSize(s)}
                      className={`h-12 min-w-12 border px-4 text-sm transition ${
                        size === s
                          ? "border-charcoal bg-charcoal text-white"
                          : available
                            ? "border-sand-light bg-white hover:border-charcoal"
                            : "cursor-not-allowed border-sand-light bg-transparent text-charcoal/30 line-through"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>

              {selected &&
                selected.stock > 0 &&
                selected.stock <= 5 && (
                  <p className="mt-3 text-xs text-red-700">
                    Only {selected.stock} left in this size
                  </p>
                )}

              {colorTotalStock === 0 && (
                <p className="mt-3 text-sm text-red-700">
                  This color is currently sold out.
                </p>
              )}
            </div>

            {/* AI tools */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setAdvisorOpen(true)}
                className="flex items-center justify-center gap-2 border border-sand bg-white px-4 py-3 text-xs uppercase tracking-widest transition hover:bg-sand"
              >
                <Ruler size={16} /> Find my size (AI)
              </button>

              {product.tryon_enabled &&
                product.garment_category === "upper_body" && (
                  <button
                    type="button"
                    onClick={() => setTryOnOpen(true)}
                    className="flex items-center justify-center gap-2 border border-sand bg-white px-4 py-3 text-xs uppercase tracking-widest transition hover:bg-sand"
                  >
                    <Sparkles size={16} /> Try it on me (AI)
                  </button>
                )}
            </div>

            {/* Quantity + add */}
            <div className="mt-8 flex gap-3">
              <QtySelector
                value={qty}
                max={maxQty}
                onChange={setQty}
              />

              <button
                type="button"
                onClick={handleAdd}
                disabled={colorTotalStock === 0}
                className="btn-primary flex-1 disabled:opacity-50"
              >
                {colorTotalStock === 0
                  ? "Sold out"
                  : selected
                    ? "Add to cart"
                    : "Select a size"}
              </button>
            </div>

            <p className="mt-4 flex items-center gap-2 text-xs text-charcoal/60">
              <Truck size={14} />
              Free shipping over Rs. 10,000 · Cash on delivery available
            </p>

            {/* Details */}
            <div className="mt-10 border-t border-sand-light">
              <Accordion
                title="Description"
                open={section === "description"}
                onToggle={() =>
                  setSection(
                    section === "description"
                      ? ""
                      : "description"
                  )
                }
              >
                {product.description ||
                  "No description available."}
              </Accordion>

              <Accordion
                title="Fabric & Fit"
                open={section === "details"}
                onToggle={() =>
                  setSection(
                    section === "details" ? "" : "details"
                  )
                }
              >
                <ul className="space-y-1">
                  {product.fabric && (
                    <li>
                      <span className="text-charcoal">
                        Fabric:
                      </span>{" "}
                      {product.fabric}
                    </li>
                  )}

                  <li className="capitalize">
                    <span className="text-charcoal">
                      Fit:
                    </span>{" "}
                    {product.fit_type}
                  </li>

                  {selected?.sku && (
                    <li>
                      <span className="text-charcoal">
                        SKU:
                      </span>{" "}
                      {selected.sku}
                    </li>
                  )}
                </ul>
              </Accordion>

              {/* Care accordion */}
              {product.care && (
                <Accordion
                  title="Care"
                  open={section === "care"}
                  onToggle={() =>
                    setSection(
                      section === "care" ? "" : "care"
                    )
                  }
                >
                  <p className="whitespace-pre-line">
                    {product.care}
                  </p>
                </Accordion>
              )}

              <Accordion
                title="Shipping & Returns"
                open={section === "shipping"}
                onToggle={() =>
                  setSection(
                    section === "shipping" ? "" : "shipping"
                  )
                }
              >
                Orders are delivered across Pakistan.
                Shipping is Rs. 250, and free above
                Rs. 10,000. Pay in cash when your parcel
                arrives. If the fit isn't right, contact
                us for an exchange.
              </Accordion>
            </div>
          </div>
        </div>

        {/* Reviews section */}
        <section id="reviews" className="mt-20 scroll-mt-28">
          <ProductReviews
            product={product}
            data={reviews}
            reload={loadReviews}
          />
        </section>

        {/* RELATED */}
        {related.length > 0 && (
          <section className="mt-24">
            <h2 className="section-title mb-10 text-center">
              You may also like
            </h2>

            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* SIZE CHART MODAL */}
      <AnimatePresence>
        {chartOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4"
            onClick={() => setChartOpen(false)}
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              className="max-h-[90vh] w-full max-w-2xl overflow-auto bg-beige p-6 sm:p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-2xl">
                  Size chart
                </h3>

                <button
                  type="button"
                  onClick={() => setChartOpen(false)}
                  aria-label="Close"
                >
                  <X size={22} />
                </button>
              </div>

              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-charcoal/60">
                  Body measurements in{" "}
                  {unit === "in"
                    ? "inches (in)"
                    : "centimetres (cm)"}
                  .
                </p>

                <UnitToggle />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] bg-white text-sm">
                  <thead>
                    <tr className="bg-charcoal text-left text-xs uppercase tracking-widest text-white">
                      <th className="px-4 py-3">Size</th>

                      {chartCols.map(([, label]) => (
                        <th
                          key={label}
                          className="px-4 py-3"
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {product.size_chart.map((row) => (
                      <tr
                        key={row.size_label}
                        className="border-b border-sand-light"
                      >
                        <td className="px-4 py-3 font-medium">
                          {row.size_label}
                        </td>

                        {chartCols.map(([key]) => (
                          <td
                            key={key}
                            className="px-4 py-3"
                          >
                            {fmtLen(row[key], unit)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI SIZE ADVISOR */}
      <SizeAdvisor
        key={product.id}
        product={product}
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        onPickSize={pickAdvisedSize}
      />

      {/* AI TRY-ON */}
      <TryOn
        key={`tryon-${product.id}`}
        product={product}
        open={tryOnOpen}
        onClose={() => setTryOnOpen(false)}
      />
    </>
  );
}
