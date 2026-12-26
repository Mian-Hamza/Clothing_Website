
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import api from "../services/api";
import ProductCard from "../components/ui/ProductCard";
import ProductGridSkeleton from "../components/ui/ProductGridSkeleton";
import Pagination from "../components/ui/Pagination";
import { STANDARD_SIZES } from "../utils/sizes";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "name", label: "Name: A to Z" },
];

// A button that opens a small panel (closes on outside click or Esc)
function Menu({ label, value, active, align = "left", width = "w-60", children }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="true"
        aria-expanded={open}
        className={`flex items-center gap-2 border px-4 py-2.5 text-sm transition ${
          active
            ? "border-charcoal bg-charcoal text-white"
            : "border-sand-light bg-white hover:border-charcoal"
        }`}
      >
        <span className="text-xs uppercase tracking-widest">{label}</span>
        {value && <span className="font-medium">{value}</span>}
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            data-flat
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className={`absolute top-full z-30 mt-2 border border-sand-light bg-white p-2 shadow-soft ${
              align === "right" ? "right-0" : "left-0"
            } ${width}`}
          >
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const Option = ({ selected, onClick, count, children }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left text-sm transition hover:bg-beige ${
      selected ? "font-medium" : "text-charcoal/80"
    }`}
  >
    <span>
      {children}
      {count !== undefined && (
        <span className="ml-1 text-charcoal/40">({count})</span>
      )}
    </span>
    {selected && <Check size={15} className="text-sand-dark" />}
  </button>
);

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const category = params.get("category") || "";
  const search = params.get("search") || "";
  const sort = params.get("sort") || "newest";
  const size = params.get("size") || "";
  const minPrice = params.get("min_price") || "";
  const maxPrice = params.get("max_price") || "";
  const featured = params.get("featured") === "true";

  const [priceMin, setPriceMin] = useState(minPrice);
  const [priceMax, setPriceMax] = useState(maxPrice);

  useEffect(() => {
    setPriceMin(minPrice);
    setPriceMax(maxPrice);
  }, [minPrice, maxPrice]);

  useEffect(() => {
    api.get("/categories").then(({ data }) => setCategories(data.categories)).catch(() => {});
  }, []);

  const queryString = params.toString();

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(false);

    api
      .get("/products", { params: { ...Object.fromEntries(params), limit: 20 } })
      .then(({ data }) => {
        if (ignore) return;
        setProducts(data.products);
        setPagination(data.pagination);
      })
      .catch(() => !ignore && setError(true))
      .finally(() => !ignore && setLoading(false));

    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    setParams(next);
  };

  const applyPrice = () => {
    const next = new URLSearchParams(params);
    priceMin ? next.set("min_price", priceMin) : next.delete("min_price");
    priceMax ? next.set("max_price", priceMax) : next.delete("max_price");
    next.delete("page");
    setParams(next);
    setFiltersOpen(false);
  };

  const clearPrice = () => {
    const next = new URLSearchParams(params);
    next.delete("min_price");
    next.delete("max_price");
    next.delete("page");
    setParams(next);
  };

  const goToPage = (p) => {
    const next = new URLSearchParams(params);
    next.set("page", String(p));
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearAll = () => {
    setParams(new URLSearchParams());
    setFiltersOpen(false);
  };

  const activeCategory = categories.find((c) => c.slug === category);
  const title = search
    ? `Results for “${search}”`
    : activeCategory?.name || (featured ? "Featured" : "All Products");

  const sortLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label || "Newest";
  const priceLabel = minPrice || maxPrice
    ? `Rs. ${minPrice || 0} – ${maxPrice || "any"}`
    : "";

  const chips = [
    category && { key: "category", label: activeCategory?.name || category },
    size && { key: "size", label: `Size ${size}` },
    minPrice && { key: "min_price", label: `Min Rs. ${minPrice}` },
    maxPrice && { key: "max_price", label: `Max Rs. ${maxPrice}` },
    search && { key: "search", label: `“${search}”` },
    featured && { key: "featured", label: "Featured" },
  ].filter(Boolean);

  const sectionTitle = "mb-4 text-xs uppercase tracking-luxe text-sand-dark";

  // Used only in the mobile drawer
  const filtersPanel = (
    <div className="space-y-10">
      <div>
        <h4 className={sectionTitle}>Category</h4>
        <ul className="space-y-3 text-sm">
          <li>
            <button
              onClick={() => {
                setParam("category", "");
                setFiltersOpen(false);
              }}
              className={!category ? "font-medium underline underline-offset-4" : "text-charcoal/70 hover:text-charcoal"}
            >
              All
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => {
                  setParam("category", c.slug);
                  setFiltersOpen(false);
                }}
                className={category === c.slug ? "font-medium underline underline-offset-4" : "text-charcoal/70 hover:text-charcoal"}
              >
                {c.name} <span className="text-charcoal/40">({c.product_count})</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h4 className={sectionTitle}>Size</h4>
        <div className="flex flex-wrap gap-2">
          {STANDARD_SIZES.map((s) => (
            <button
              key={s}
              onClick={() => {
                setParam("size", size === s ? "" : s);
                setFiltersOpen(false);
              }}
              className={`h-10 min-w-10 border px-3 text-sm transition ${
                size === s
                  ? "border-charcoal bg-charcoal text-white"
                  : "border-sand-light bg-white hover:border-charcoal"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className={sectionTitle}>Price (PKR)</h4>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={priceMin}
            onChange={(e) => setPriceMin(e.target.value)}
            className="input !px-3 !py-2"
          />
          <span className="text-charcoal/40">–</span>
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={priceMax}
            onChange={(e) => setPriceMax(e.target.value)}
            className="input !px-3 !py-2"
          />
        </div>
        <button onClick={applyPrice} className="btn-outline mt-3 w-full !py-2">
          Apply
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="container-wide py-6">
        <h1 className="sr-only">{title}</h1>

        {/* Top bar: filters beside Sort by */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-charcoal/60">
            {loading
              ? "Loading..."
              : `${pagination.total} item${pagination.total === 1 ? "" : "s"}`}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {/* large screens: dropdowns */}
            <div className="hidden items-center gap-3 lg:flex">
              <Menu label="Category" value={activeCategory?.name} active={Boolean(category)}>
                {(close) => (
                  <>
                    <Option selected={!category} onClick={() => { setParam("category", ""); close(); }}>
                      All
                    </Option>
                    {categories.map((c) => (
                      <Option
                        key={c.id}
                        selected={category === c.slug}
                        count={c.product_count}
                        onClick={() => { setParam("category", c.slug); close(); }}
                      >
                        {c.name}
                      </Option>
                    ))}
                  </>
                )}
              </Menu>

              <Menu label="Size" value={size} active={Boolean(size)} width="w-64">
                {(close) => (
                  <div className="p-1">
                    <div className="flex flex-wrap gap-2">
                      {STANDARD_SIZES.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setParam("size", size === s ? "" : s);
                            close();
                          }}
                          className={`h-10 min-w-10 border px-3 text-sm transition ${
                            size === s
                              ? "border-charcoal bg-charcoal text-white"
                              : "border-sand-light bg-white hover:border-charcoal"
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    {size && (
                      <button
                        type="button"
                        onClick={() => { setParam("size", ""); close(); }}
                        className="mt-3 text-xs uppercase tracking-widest text-charcoal/60 underline underline-offset-4"
                      >
                        Clear size
                      </button>
                    )}
                  </div>
                )}
              </Menu>

              <Menu label="Price" value={priceLabel} active={Boolean(minPrice || maxPrice)} width="w-72">
                {(close) => (
                  <div className="p-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        placeholder="Min"
                        value={priceMin}
                        onChange={(e) => setPriceMin(e.target.value)}
                        className="input !px-3 !py-2"
                      />
                      <span className="text-charcoal/40">–</span>
                      <input
                        type="number"
                        min="0"
                        placeholder="Max"
                        value={priceMax}
                        onChange={(e) => setPriceMax(e.target.value)}
                        className="input !px-3 !py-2"
                      />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => { clearPrice(); close(); }}
                        className="btn-outline !py-2 !text-xs"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => { applyPrice(); close(); }}
                        className="btn-primary !py-2 !text-xs"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                )}
              </Menu>
            </div>

            {/* small screens: filters drawer button */}
            <button
              onClick={() => setFiltersOpen(true)}
              className="flex items-center gap-2 border border-charcoal px-4 py-2.5 text-xs uppercase tracking-widest lg:hidden"
            >
              <SlidersHorizontal size={14} /> Filters
            </button>

            <span className="hidden h-7 w-px bg-sand-light lg:block" />

            <Menu label="Sort by" value={sortLabel} active={false} align="right" width="w-56">
              {(close) =>
                SORT_OPTIONS.map((o) => (
                  <Option
                    key={o.value}
                    selected={sort === o.value}
                    onClick={() => {
                      setParam("sort", o.value === "newest" ? "" : o.value);
                      close();
                    }}
                  >
                    {o.label}
                  </Option>
                ))
              }
            </Menu>
          </div>
        </div>

        {chips.length > 0 && (
          <div className="mb-8 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <button
                key={c.key}
                onClick={() => setParam(c.key, "")}
                className="flex items-center gap-2 bg-sand-light px-3 py-1.5 text-xs hover:bg-sand"
              >
                {c.label} <X size={12} />
              </button>
            ))}
            <button
              onClick={clearAll}
              className="ml-2 text-xs uppercase tracking-widest text-charcoal/60 underline underline-offset-4"
            >
              Clear all
            </button>
          </div>
        )}

        {loading ? (
          <ProductGridSkeleton count={10} />
        ) : error ? (
          <div className="py-20 text-center">
            <p className="mb-4 text-charcoal/60">
              We couldn't load the products. Please try again.
            </p>
            <button
              onClick={() => setParams(new URLSearchParams(params))}
              className="btn-outline"
            >
              Retry
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-display text-2xl">No products found</p>
            <p className="mb-6 mt-2 text-sm text-charcoal/60">
              Try changing or clearing your filters.
            </p>
            <button onClick={clearAll} className="btn-primary">
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {products.map((p) => (
                <ProductCard key={`${p.id}-${p.color ?? ""}`} product={p} />
              ))}
            </div>
            <Pagination
              page={pagination.page}
              pages={pagination.pages}
              onChange={goToPage}
            />
          </>
        )}
      </div>

      {/* Mobile filter drawer */}
      <AnimatePresence>
        {filtersOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-charcoal/60 lg:hidden"
              onClick={() => setFiltersOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed left-0 top-0 z-50 h-full w-80 max-w-[85%] overflow-y-auto bg-beige p-6 lg:hidden"
            >
              <div className="mb-8 flex items-center justify-between">
                <h3 className="font-display text-2xl">Filters</h3>
                <button onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                  <X size={22} />
                </button>
              </div>
              {filtersPanel}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
