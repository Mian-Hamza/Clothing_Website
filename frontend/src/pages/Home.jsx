import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Ruler, Sparkles, Truck, Banknote, RefreshCcw, ArrowRight } from "lucide-react";
import api from "../services/api";
import ProductCard from "../components/ui/ProductCard";
import ProductGridSkeleton from "../components/ui/ProductGridSkeleton";

// Replace with your own photo later: put it in frontend/public/hero.jpg and use "/hero.jpg"
const HERO_IMAGE = "https://placehold.co/900x1100/C6AD91/171717?text=FUNOON";

const perks = [
  { icon: Truck, title: "Free shipping", text: "On orders over Rs. 10,000" },
  { icon: Banknote, title: "Cash on delivery", text: "Pay when your order arrives" },
  { icon: RefreshCcw, title: "Easy returns", text: "Hassle-free exchange policy" },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.12, duration: 0.6 } }),
};

function SectionHead({ eyebrow, title, link }) {
  return (
    <div className="mb-10 flex items-end justify-between">
      <div>
        <p className="mb-2 text-xs uppercase tracking-luxe text-sand-dark">{eyebrow}</p>
        <h2 className="section-title">{title}</h2>
      </div>
      {link && (
        <Link to={link} className="hidden items-center gap-2 text-xs uppercase tracking-widest hover:text-sand-dark sm:flex">
          View all <ArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}

export default function Home() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.get("/categories"),
      api.get("/products", { params: { featured: "true", limit: 4 } }),
      api.get("/products", { params: { sort: "newest", limit: 8 } }),
    ])
      .then(([c, f, l]) => {
        if (ignore) return;
        setCategories(c.data.categories);
        setFeatured(f.data.products);
        setLatest(l.data.products);
      })
      .catch(() => {})
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <>
      {/* HERO */}
      <section className="overflow-hidden bg-charcoal text-white">
        <div className="container-page grid items-center gap-12 py-16 md:grid-cols-2 md:py-24">
          <div>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={0}
              className="mb-6 text-xs uppercase tracking-luxe text-sand">
              New Season Collection
            </motion.p>
            <motion.h1 variants={fadeUp} initial="hidden" animate="show" custom={1}
              className="font-display text-5xl leading-[1.1] md:text-7xl">
              Timeless elegance, <span className="italic text-sand">tailored</span> for you.
            </motion.h1>
            <motion.p variants={fadeUp} initial="hidden" animate="show" custom={2}
              className="mt-6 max-w-md text-white/60">
              Thoughtfully crafted pieces in refined fabrics. Find your perfect size with our AI advisor
              and preview every piece on yourself before you buy.
            </motion.p>
            <motion.div variants={fadeUp} initial="hidden" animate="show" custom={3}
              className="mt-10 flex flex-wrap gap-4">
              <Link to="/shop" className="btn-sand">Shop the collection</Link>
              <Link to="/shop?featured=true" className="btn-outline !border-white !text-white hover:!bg-white hover:!text-charcoal">
                Featured
              </Link>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="relative mx-auto w-full max-w-md"
          >
            <div className="absolute -bottom-5 -right-5 h-full w-full border border-sand" />
            <img src={HERO_IMAGE} alt="Funoon collection" className="relative aspect-[4/5] w-full object-cover" />
          </motion.div>
        </div>
      </section>

      {/* PERKS */}
      <section className="border-b border-sand-light bg-white">
        <div className="container-page grid divide-y divide-sand-light sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {perks.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center justify-center gap-4 py-6">
              <Icon size={26} className="text-sand-dark" />
              <div>
                <p className="text-sm font-medium">{title}</p>
                <p className="text-xs text-charcoal/60">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CATEGORIES */}
      {categories.length > 0 && (
        <section className="container-page py-20">
          <SectionHead eyebrow="Browse" title="Shop by category" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <Link key={c.id} to={`/shop?category=${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden bg-sand-light">
                <img
                  src={c.image_url || `https://placehold.co/600x750/C6AD91/171717?text=${encodeURIComponent(c.name)}`}
                  alt={c.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/70 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                  <h3 className="font-display text-3xl">{c.name}</h3>
                  <p className="mt-1 flex items-center gap-2 text-xs uppercase tracking-widest text-sand">
                    {c.product_count} items <ArrowRight size={14} className="transition group-hover:translate-x-1" />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FEATURED */}
      <section className="container-page pb-20">
        <SectionHead eyebrow="Handpicked" title="Featured pieces" link="/shop?featured=true" />
        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : featured.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <p className="text-charcoal/60">No featured products yet.</p>
        )}
      </section>

      {/* AI BANNER */}
      <section className="bg-charcoal text-white">
        <div className="container-page grid gap-px bg-white/10 py-0 md:grid-cols-2">
          <div className="bg-charcoal py-16 pr-0 md:pr-12">
            <Ruler className="mb-5 text-sand" size={34} />
            <h3 className="font-display text-3xl md:text-4xl">Never guess your size again</h3>
            <p className="mt-4 max-w-md text-white/60">
              Tell our AI Size Advisor your sleeve length, chest width and body length. It checks the
              exact measurements of the piece and recommends your best fit.
            </p>
            <Link to="/shop" className="btn-sand mt-8">Find my size</Link>
          </div>
          <div className="bg-charcoal py-16 pl-0 md:pl-12">
            <Sparkles className="mb-5 text-sand" size={34} />
            <h3 className="font-display text-3xl md:text-4xl">See it on yourself</h3>
            <p className="mt-4 max-w-md text-white/60">
              Upload a photo and our AI Virtual Try-On shows how the article looks on you, before
              you ever place an order.
            </p>
            <Link to="/shop" className="btn-outline mt-8 !border-white !text-white hover:!bg-white hover:!text-charcoal">
              Try it on
            </Link>
          </div>
        </div>
      </section>

      {/* NEW ARRIVALS */}
      <section className="container-page py-20">
        <SectionHead eyebrow="Just landed" title="New arrivals" link="/shop?sort=newest" />
        {loading ? (
          <ProductGridSkeleton count={8} />
        ) : latest.length ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
            {latest.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        ) : (
          <p className="text-charcoal/60">New products are coming soon.</p>
        )}
        <div className="mt-12 text-center sm:hidden">
          <Link to="/shop" className="btn-outline">View all products</Link>
        </div>
      </section>
    </>
  );
}