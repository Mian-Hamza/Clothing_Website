import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { SlidersHorizontal, X } from "lucide-react";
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
  const page = Number(params.get("page")) || 1;

  const [priceMin, setPriceMin] = useState(minPrice);
  const [priceMax, setPriceMax] = useState(maxPrice);
  useEffect(() => {
    setPriceMin(minPrice);
    setPriceMax(maxPrice);
  }, [minPrice, maxPrice]);

  useEffect(() => {
    api.get("/categories").then(({ data }) => setCategories(data.categories)).catch(() => {});
  }, []);

  // Fetch whenever any URL parameter changes
  const queryString = params.toString();
  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError(false);
    api
      .get("/products", { params: { ...Object.fromEntries(params), limit: 12 } })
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
  const title = search ? `Results for “${search}”` : activeCategory?.name || (featured ? "Featured" : "All Products");

  const chips = [
    category && { key: "category", label: activeCategory?.name || category },
    size && { key: "size", label: `Size ${size}` },
    minPrice && { key: "min_price", label: `Min Rs. ${minPrice}` },
    maxPrice && { key: "max_price", label: `Max Rs. ${maxPrice}` },
    search && { key: "search", label: `“${search}”` },
    featured && { key: "featured", label: "Featured" },
  ].filter(Boolean);

  const sectionTitle = "mb-4 text-xs uppercase tracking-luxe text-sand-dark";

  const filtersPanel = (
    <div className="space-y-10">
      <div>
        <h4 className={sectionTitle}>Category</h4>
        <ul className="space-y-3 text-sm">
          <li>
            <button onClick={() => { setParam("category", ""); setFiltersOpen(false); }}
              className={!category ? "font-medium underline underline-offset-4" : "text-charcoal/70 hover:text-charcoal"}>
              All
            </button>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <button onClick={() => { setParam("category", c.slug); setFiltersOpen(false); }}
                className={category === c.slug ? "font-medium underline underline-offset-4" : "text-charcoal/70 hover:text-charcoal"}>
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
            <button key={s} onClick={() => { setParam("size", size === s ? "" : s); setFiltersOpen(false); }}
              className={`h-10 min-w-10 border px-3 text-sm transition ${
                size === s ? "border-charcoal bg-charcoal text-white" : "border-sand-light bg-white hover:border-charcoal"
              }`}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h4 className={sectionTitle}>Price (PKR)</h4>
        <div className="flex items-center gap-2">
          <input type="number" min="0" placeholder="Min" value={priceMin}
            onChange={(e) => setPriceMin(e.target.value)} className="input !px-3 !py-2" />
          <span className="text-charcoal/40">–</span>
          <input type="number" min="0" placeholder="Max" value={priceMax}
            onChange={(e) => setPriceMax(e.target.value)} className="input !px-3 !py-2" />
        </div>
        <button onClick={applyPrice} className="btn-outline mt-3 w-full !py-2">Apply</button>
      </div>
    </div>
  );

  return (
    <>
      {/* Page header */}
      <section className="border-b border-sand-light bg-white">
        <div className="container-page py-12 text-center">
          <p className="mb-2 text-xs uppercase tracking-luxe text-sand-dark">Funoon</p>
          <h1 className="section-title">{title}</h1>
          {activeCategory?.description && !search && (
            <p className="mx-auto mt-3 max-w-xl text-sm text-charcoal/60">{activeCategory.description}</p>
          )}
        </div>
      </section>

      <div className="container-page py-10">
        {/* Toolbar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button onClick={() => setFiltersOpen(true)}
              className="flex items-center gap-2 border border-charcoal px-4 py-2 text-xs uppercase tracking-widest lg:hidden">
              <SlidersHorizontal size={14} /> Filters
            </button>
            <p className="text-sm text-charcoal/60">
              {loading ? "Loading..." : `${pagination.total} product${pagination.total === 1 ? "" : "s"}`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="sort" className="hidden text-xs uppercase tracking-widest text-charcoal/60 sm:block">Sort by</label>
            <select id="sort" value={sort} onChange={(e) => setParam("sort", e.target.value === "newest" ? "" : e.target.value)}
              className="border border-sand-light bg-white px-4 py-2 text-sm focus:border-charcoal focus:outline-none">
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        </div>

        {/* Active filter chips */}
        {chips.length > 0 && (
          <div className="mb-8 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <button key={c.key} onClick={() => setParam(c.key, "")}
                className="flex items-center gap-2 bg-sand-light px-3 py-1.5 text-xs hover:bg-sand">
                {c.label} <X size={12} />
              </button>
            ))}
            <button onClick={clearAll} className="ml-2 text-xs uppercase tracking-widest text-charcoal/60 underline underline-offset-4">
              Clear all
            </button>
          </div>
        )}

        <div className="grid gap-12 lg:grid-cols-[220px_1fr]">
          <aside className="hidden lg:block">{filtersPanel}</aside>

          <div>
            {loading ? (
              <ProductGridSkeleton count={6} className="grid-cols-2 xl:grid-cols-3" />
            ) : error ? (
              <div className="py-20 text-center">
                <p className="mb-4 text-charcoal/60">We couldn't load the products. Please try again.</p>
                <button onClick={() => setParams(new URLSearchParams(params))} className="btn-outline">Retry</button>
              </div>
            ) : products.length === 0 ? (
              <div className="py-20 text-center">
                <p className="font-display text-2xl">No products found</p>
                <p className="mb-6 mt-2 text-sm text-charcoal/60">Try changing or clearing your filters.</p>
                <button onClick={clearAll} className="btn-primary">Clear filters</button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 xl:grid-cols-3">
                  {products.map((p) => <ProductCard key={p.id} product={p} />)}
                </div>
                <Pagination page={pagination.page} pages={pagination.pages} onChange={goToPage} />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile filter drawer */}
      <AnimatePresence>
        {filtersOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-charcoal/60 lg:hidden" onClick={() => setFiltersOpen(false)} />
            <motion.aside initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed left-0 top-0 z-50 h-full w-80 max-w-[85%] overflow-y-auto bg-beige p-6 lg:hidden">
              <div className="mb-8 flex items-center justify-between">
                <h3 className="font-display text-2xl">Filters</h3>
                <button onClick={() => setFiltersOpen(false)} aria-label="Close filters"><X size={22} /></button>
              </div>
              {filtersPanel}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}