
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  RefreshCcw,
  Ruler,
  Gem,
  Shirt,
  Truck,
} from "lucide-react";
import api from "../services/api";
import ProductCard from "../components/ui/ProductCard";
import ProductGridSkeleton from "../components/ui/ProductGridSkeleton";
import { cdn } from "../utils/cdn";

const FALLBACKS = ["C6AD91", "E3D5C3", "A88F72"].map(
  (c) => `https://placehold.co/700x900/${c}/171717?text=FUNOON`
);

const MARQUEE = [
  "New season",
  "Free shipping over Rs. 10,000",
  "Cash on delivery",
  "Easy exchange",
  "Crafted with care",
];

const PERKS = [
  { icon: Truck, title: "Free shipping", text: "On orders over Rs. 10,000" },
  { icon: Banknote, title: "Cash on delivery", text: "Pay when your order arrives" },
  { icon: RefreshCcw, title: "Easy exchange", text: "Hassle-free if the fit isn't right" },
  { icon: Ruler, title: "Perfect fit", text: "A size chart on every piece" },
];

// Edit these three points to tell your own story
const STORY = [
  { title: "Refined fabrics", text: "Breathable, comfortable materials chosen for everyday wear." },
  { title: "Considered cuts", text: "Clean lines and balanced proportions that never go out of style." },
  { title: "Made for you", text: "Detailed size charts on every piece, so you can order with confidence." },
];

const ease = [0.22, 1, 0.36, 1];

// ---------- helpers ----------
function Reveal({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, delay, ease }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function Word({ children, i, em }) {
  return (
    <span className="mr-[0.25em] inline-block overflow-hidden pb-[0.14em] align-bottom">
      <motion.span
        className={`inline-block ${em ? "italic text-sand" : ""}`}
        initial={{ y: "110%" }}
        animate={{ y: 0 }}
        transition={{ delay: 0.15 + i * 0.09, duration: 0.8, ease }}
      >
        {children}
      </motion.span>
    </span>
  );
}

function SectionHead({ eyebrow, title, link, center }) {
  return (
    <Reveal
      className={`mb-8 flex flex-wrap items-end gap-4 ${
        center ? "justify-center text-center" : "justify-between"
      }`}
    >
      <div>
        <p
          className={`mb-3 flex items-center gap-3 text-xs uppercase tracking-luxe text-sand-dark ${
            center ? "justify-center" : ""
          }`}
        >
          <span className="h-px w-8 bg-sand" /> {eyebrow}{" "}
          {center && <span className="h-px w-8 bg-sand" />}
        </p>
        <h2 className="font-display text-4xl md:text-5xl">{title}</h2>
      </div>

      {link && (
        <Link
          to={link}
          className="group hidden items-center gap-2 border-b border-charcoal pb-1 text-xs uppercase tracking-widest transition hover:border-sand-dark hover:text-sand-dark sm:flex"
        >
          View all{" "}
          <ArrowRight
            size={14}
            className="transition-transform group-hover:translate-x-1"
          />
        </Link>
      )}
    </Reveal>
  );
}

function ProductGrid({ products }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((p, i) => (
        <Reveal key={`${p.id}-${p.color ?? ""}`} delay={(i % 4) * 0.08}>
          <ProductCard product={p} />
        </Reveal>
      ))}
    </div>
  );
}

function Marquee() {
  const row = (
    <ul className="flex shrink-0 items-center gap-10 pr-10">
      {MARQUEE.map((t) => (
        <li
          key={t}
          className="flex items-center gap-10 whitespace-nowrap text-xs uppercase tracking-luxe"
        >
          <span>{t}</span>
          <Gem size={14} />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="overflow-hidden bg-sand py-3.5 text-charcoal">
      <div className="animate-marquee flex w-max">
        {row}
        <div aria-hidden="true" className="flex">
          {row}
        </div>
      </div>
    </div>
  );
}

function SpinBadge() {
  return (
    <div className="relative flex h-28 w-28 items-center justify-center rounded-full bg-charcoal ring-1 ring-sand/40">
      <svg
        viewBox="0 0 120 120"
        className="slow-rotate absolute inset-0 h-full w-full text-sand"
        aria-hidden="true"
      >
        <defs>
          <path
            id="funoon-badge-circle"
            d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"
          />
        </defs>
        <text fill="currentColor" fontSize="9">
          <textPath
            href="#funoon-badge-circle"
            textLength="270"
            lengthAdjust="spacing"
          >
            FUNOON · NEW SEASON · FUNOON · NEW SEASON ·
          </textPath>
        </text>
      </svg>
      <Shirt size={22} className="text-sand" />
    </div>
  );
}

function GlassCard({ icon: Icon, title, text, className, dur, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 1, duration: 0.6, ease }}
      className={`absolute ${className}`}
    >
      <div
        className="animate-float"
        style={{ "--dur": dur, "--delay": delay, "--float": "10px" }}
      >
        <div className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 shadow-soft backdrop-blur-md">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sand text-charcoal">
            <Icon size={16} />
          </span>
          <div>
            <p className="text-sm leading-tight">{title}</p>
            <p className="text-[11px] text-white/60">{text}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ---------- page ----------
export default function Home() {
  const [categories, setCategories] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [latest, setLatest] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    Promise.all([
      api.get("/categories"),
      api.get("/products", { params: { featured: "true", limit: 5 } }),
      api.get("/products", { params: { sort: "newest", limit: 10 } }),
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

  // The hero collage uses your own product photos
  const photos = [
    ...new Set([...featured, ...latest].map((p) => p.image_url).filter(Boolean)),
  ];
  const shots = [...photos, ...FALLBACKS].slice(0, 3).map((u) => cdn(u, 900));
  const storyImage = cdn(photos[3] || photos[0] || FALLBACKS[1], 900);

  return (
    <MotionConfig reducedMotion="user">
      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-charcoal text-white">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-sand/10 blur-3xl" />
          <div className="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-sand/15 blur-3xl" />
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage: "radial-gradient(#fff 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }}
          />
        </div>

        <div className="container-page relative grid items-center gap-14 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <motion.p
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-6 flex items-center gap-3 text-xs uppercase tracking-luxe text-sand"
            >
              <span className="h-px w-10 bg-sand" /> New season collection
            </motion.p>

            <h1 className="font-display text-5xl leading-[1.08] md:text-7xl">
              <span className="block">
                <Word i={0}>Timeless</Word>
                <Word i={1}>elegance,</Word>
              </span>
              <span className="block">
                <Word i={2} em>
                  tailored
                </Word>
                <Word i={3}>for</Word>
                <Word i={4}>you.</Word>
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.7 }}
              className="mt-7 max-w-md leading-relaxed text-white/60"
            >
              Thoughtfully crafted pieces in refined fabrics. Discover clothing
              made to be worn, loved and returned to, season after season.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.85, duration: 0.7 }}
              className="mt-10 flex flex-wrap gap-4"
            >
              <Link to="/shop" className="btn-sand">
                Shop the collection
              </Link>
              <Link
                to="/shop?featured=true"
                className="btn-outline !border-white !text-white hover:!bg-white hover:!text-charcoal"
              >
                Explore featured
              </Link>
            </motion.div>
          </div>

          {/* collage */}
          <div className="relative mx-auto h-[440px] w-full max-w-lg sm:h-[540px] lg:h-[580px]">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.8 }}
              className="absolute right-2 top-0 h-[86%] w-[56%] rounded-t-full border border-sand/50"
            />
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.9, ease }}
              className="absolute left-0 top-12 h-[78%] w-[54%] overflow-hidden rounded-t-full bg-sand-light"
            >
              <img
                src={shots[0]}
                alt="Funoon collection"
                className="h-full w-full object-cover"
              />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 60 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.9, ease }}
              className="absolute bottom-0 right-0 h-[70%] w-[50%] overflow-hidden rounded-t-full border-[6px] border-charcoal bg-sand-light"
            >
              <img src={shots[1]} alt="" className="h-full w-full object-cover" />
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.8, duration: 0.6, ease }}
              className="absolute bottom-6 left-[28%] h-24 w-24 overflow-hidden rounded-full border-4 border-charcoal bg-sand-light"
            >
              <img src={shots[2]} alt="" className="h-full w-full object-cover" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.9, duration: 0.6, ease }}
              className="absolute left-[40%] top-1"
            >
              <SpinBadge />
            </motion.div>

            <GlassCard
              icon={Truck}
              title="Free shipping"
              text="Orders over Rs. 10,000"
              className="-left-2 bottom-28"
              dur="6s"
              delay="0s"
            />
            <GlassCard
              icon={Banknote}
              title="Cash on delivery"
              text="Pay when it arrives"
              className="right-0 top-[34%]"
              dur="7s"
              delay="-3s"
            />
          </div>
        </div>
      </section>

      <Marquee />

      {/* ================= CATEGORIES ================= */}
      {categories.length > 0 && (
        <section className="container-page py-12">
          <SectionHead eyebrow="Browse" title="Shop by category" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c, i) => (
              <Reveal key={c.id} delay={i * 0.1}>
                <Link
                  to={`/shop?category=${c.slug}`}
                  className="group relative block aspect-[4/5] overflow-hidden bg-sand-light"
                >
                  <img
                    src={
                      cdn(c.image_url, 900) ||
                      `https://placehold.co/600x750/C6AD91/171717?text=${encodeURIComponent(c.name)}`
                    }
                    alt={c.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-[1200ms] ease-out group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/10 to-transparent transition-opacity duration-500 group-hover:opacity-90" />
                  <span className="pointer-events-none absolute inset-3 border border-white/0 transition-colors duration-500 group-hover:border-white/50" />
                  <span className="absolute left-6 top-6 text-xs tracking-luxe text-white/80">
                    0{i + 1}
                  </span>
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6 text-white">
                    <div>
                      <h3 className="font-display text-3xl">{c.name}</h3>
                      <p className="mt-1 text-xs uppercase tracking-widest text-sand">
                        {c.product_count} items
                      </p>
                    </div>
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/50 transition-all duration-300 group-hover:border-sand group-hover:bg-sand group-hover:text-charcoal">
                      <ArrowUpRight
                        size={20}
                        className="transition-transform duration-300 group-hover:rotate-45"
                      />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ================= FEATURED ================= */}
      <section className="bg-white py-10">
        <div className="container-wide">
          <SectionHead
            eyebrow="Handpicked"
            title="Featured pieces"
            link="/shop?featured=true"
            center
          />
          {loading ? (
            <ProductGridSkeleton count={5} />
          ) : featured.length ? (
            <ProductGrid products={featured} />
          ) : (
            <p className="text-center text-charcoal/60">
              No featured products yet.
            </p>
          )}
        </div>
      </section>

      {/* ================= STORY ================= */}
      <section className="container-page py-14">
        <div className="grid items-center gap-16 lg:grid-cols-2">
          <Reveal className="relative mx-auto w-full max-w-md lg:mx-0">
            <div className="absolute -bottom-6 -left-6 h-full w-full border border-sand" />
            <img
              src={storyImage}
              alt=""
              loading="lazy"
              className="relative aspect-[4/5] w-full bg-sand-light object-cover"
            />
            <div
              className="animate-float absolute -right-5 top-10"
              style={{ "--dur": "7s", "--float": "10px" }}
            >
              <div className="flex items-center gap-3 rounded-2xl bg-charcoal px-4 py-3 text-white shadow-soft">
                <Shirt size={18} className="text-sand" />
                <p className="text-xs uppercase tracking-widest">New season</p>
              </div>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <p className="mb-3 flex items-center gap-3 text-xs uppercase tracking-luxe text-sand-dark">
              <span className="h-px w-8 bg-sand" /> Our approach
            </p>
            <h2 className="font-display text-4xl leading-tight md:text-5xl">
              Thoughtfully designed,{" "}
              <span className="italic text-sand-dark">made to be worn.</span>
            </h2>
            <p className="mt-5 max-w-lg leading-relaxed text-charcoal/70">
              At Funoon we believe great clothing should feel as good as it
              looks. Every piece is chosen for its fabric, its cut and the way
              it moves with you.
            </p>
            <ul className="mt-8 space-y-6">
              {STORY.map((s, i) => (
                <li key={s.title} className="flex gap-5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sand font-display text-lg text-sand-dark">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-display text-xl">{s.title}</p>
                    <p className="mt-1 text-sm text-charcoal/60">{s.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <Link to="/shop" className="btn-primary mt-10">
              Discover the collection
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ================= NEW ARRIVALS ================= */}
      <section className="bg-white py-10">
        <div className="container-wide">
          <SectionHead
            eyebrow="Just landed"
            title="New arrivals"
            link="/shop?sort=newest"
            center
          />
          {loading ? (
            <ProductGridSkeleton count={10} />
          ) : latest.length ? (
            <ProductGrid products={latest} />
          ) : (
            <p className="text-center text-charcoal/60">
              New products are coming soon.
            </p>
          )}

          <div className="mt-10 text-center">
            <Link to="/shop" className="btn-outline">
              View all products
            </Link>
          </div>
        </div>
      </section>

      {/* ================= PERKS ================= */}
      <section className="container-page py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {PERKS.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 0.08}>
              <div className="group flex flex-col items-center text-center">
                <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-sand-light text-sand-dark transition-all duration-300 group-hover:-translate-y-1 group-hover:bg-charcoal group-hover:text-sand">
                  <Icon size={26} />
                </span>
                <p className="font-display text-xl">{title}</p>
                <p className="mt-1 text-sm text-charcoal/60">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </MotionConfig>
  );
}
