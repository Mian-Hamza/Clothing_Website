import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  Search, ShoppingBag, User, X, LogOut, Package, LayoutDashboard,
  ArrowUpRight, Sparkles, Phone, Mail, ChevronDown, ChevronRight,
} from "lucide-react";
import { FaInstagram, FaFacebookF } from "react-icons/fa";
import { useAuthStore } from "../../store/authStore";
import { useCartStore, selectCartCount } from "../../store/cartStore";
import { useUiStore } from "../../store/uiStore";
import HamburgerIcon from "../ui/HamburgerIcon";

const NAV_LINKS = [
  { to: "/", label: "Home", note: "Welcome to Funoon" },
  { to: "/shop", label: "Shop", note: "All products" },
  { to: "/shop?category=men", label: "Men", note: "Shirts, kurtas & more" },
  { to: "/shop?category=women", label: "Women", note: "Kurtis, dresses & more" },
  { to: "/shop?category=accessories", label: "Accessories", note: "Finish the look" },
];

const linkClass =
  "relative text-xs uppercase tracking-widest after:absolute after:left-0 after:-bottom-1 after:h-px after:bg-charcoal after:transition-all hover:after:w-full";

// Which menu link matches the current page?
const isActive = (to, location) => {
  const [path, search = ""] = to.split("?");
  if (location.pathname !== path) return false;
  if (path !== "/shop") return true;
  const want = new URLSearchParams(search).get("category") || "";
  const have = new URLSearchParams(location.search).get("category") || "";
  return want === have;
};

// Drawer animation: it slides in, then its content cascades in one piece at a time
const drawerVariants = {
  closed: { x: "-100%", transition: { duration: 0.3, ease: [0.4, 0, 1, 1] } },
  open: {
    x: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1], when: "beforeChildren", staggerChildren: 0.07 },
  },
};
const itemVariants = {
  closed: { opacity: 0, x: -20 },
  open: { opacity: 1, x: 0, transition: { duration: 0.35, ease: "easeOut" } },
};

const MenuLink = ({ to, icon: Icon, title, note, accent }) => (
  <Link
    to={to}
    className="group/item flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors duration-200 hover:bg-beige"
  >
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sand-dark transition-colors duration-200 group-hover/item:bg-charcoal group-hover/item:text-sand ${
        accent ? "bg-sand/30" : "bg-beige"
      }`}
    >
      <Icon size={17} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-sm leading-tight">{title}</span>
      <span className="block text-xs text-charcoal/50">{note}</span>
    </span>
    <ChevronRight
      size={16}
      className="-translate-x-1 text-charcoal/30 opacity-0 transition-all duration-200 group-hover/item:translate-x-0 group-hover/item:opacity-100"
    />
  </Link>
);

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");
  const [headerH, setHeaderH] = useState(96);
  const headerRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const count = useCartStore(selectCartCount);
  const openCart = useUiStore((s) => s.openCart);

  // Close menus whenever the page changes
  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  // Keep the drawer attached to the bottom edge of the navbar
  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el || !mobileOpen) return;
    const update = () => setHeaderH(el.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mobileOpen]);

  // While the drawer is open: lock page scroll, Esc closes it, widening the window closes it
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setMobileOpen(false);
    const onResize = () => window.innerWidth >= 1024 && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [mobileOpen]);

  const toggleMenu = () => {
    setSearchOpen(false);
    setMobileOpen((v) => !v);
  };
  const toggleSearch = () => {
    setMobileOpen(false);
    setSearchOpen((v) => !v);
  };
  const handleCart = () => {
    setMobileOpen(false);
    openCart();
  };

  const submitSearch = (e) => {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    navigate(`/shop?search=${encodeURIComponent(term)}`);
    setQ("");
  };

  const handleLogout = () => {
    logout();
    toast.success("Logged out");
    navigate("/");
  };

  const firstName = user?.full_name?.split(" ")[0];

  return (
    <header ref={headerRef} className="sticky top-0 z-40">
      {/* Announcement bar */}
      <div className="bg-charcoal px-4 py-2 text-center text-[11px] uppercase tracking-widest text-sand">
        Free shipping on orders over Rs. 10,000 · Cash on delivery available
      </div>

      {/* Navbar: translucent glass */}
      <div className="border-b border-sand-light/60 bg-beige/60 backdrop-blur-xl backdrop-saturate-150">
        <div className="container-page flex h-16 items-center">
          {/* Left */}
          <div className="flex flex-1 items-center">
            <button
              className="-ml-2 p-2 lg:hidden"
              onClick={toggleMenu}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              <HamburgerIcon open={mobileOpen} />
            </button>
            <nav className="hidden items-center gap-8 lg:flex">
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.label}
                  to={l.to}
                  className={`${linkClass} ${isActive(l.to, location) ? "after:w-full" : "after:w-0"}`}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Logo */}
         {/* Logo */}
<Link to="/" aria-label="Funoon home" className="shrink-0">
  <img src="/funoon-logo-black.png" alt="Funoon" className="h-8 w-auto md:h-10" />
</Link>
          {/* Right */}
          <div className="flex flex-1 items-center justify-end gap-1 sm:gap-3">
            <button onClick={toggleSearch} className="p-2 transition hover:text-sand-dark" aria-label="Search">
              {searchOpen ? <X size={20} /> : <Search size={20} />}
            </button>

           {/* Account (desktop) */}
{user ? (
  <div className="group relative hidden sm:block">
    <button
      className="flex items-center gap-2 rounded-full p-2 transition hover:text-sand-dark group-hover:text-sand-dark"
      aria-label="Account"
      aria-haspopup="menu"
    >
      <User size={20} />
      <span className="hidden text-xs uppercase tracking-widest xl:inline">{firstName}</span>
      <ChevronDown size={14} className="hidden transition-transform duration-300 group-hover:rotate-180 xl:block" />
    </button>

    <div className="pointer-events-none invisible absolute right-0 top-full origin-top-right translate-y-2 scale-95 pt-3 opacity-0 transition-all duration-200 ease-out group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:scale-100 group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:visible group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100">
      <div className="relative w-72 rounded-2xl border border-sand-light bg-white shadow-[0_24px_60px_-20px_rgba(23,23,23,0.35)]">
        {/* pointer notch */}
        <span className="absolute -top-1.5 right-6 h-3 w-3 rotate-45 border-l border-t border-sand-light bg-beige" />

        {/* profile */}
        <div className="flex items-center gap-3 rounded-t-2xl bg-beige px-5 py-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-charcoal font-display text-lg text-sand ring-2 ring-sand/40">
            {user.full_name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate font-display text-lg leading-tight">{user.full_name}</p>
              {user.role === "admin" && (
                <span className="rounded-full bg-sand/40 px-2 py-0.5 text-[9px] uppercase tracking-widest text-sand-dark">Admin</span>
              )}
            </div>
            <p className="truncate text-xs text-charcoal/50">{user.email}</p>
          </div>
        </div>

        {/* links */}
        <div className="space-y-0.5 p-2">
          <MenuLink to="/account" icon={User} title="My Account" note="Profile & measurements" />
          <MenuLink to="/account?tab=orders" icon={Package} title="My Orders" note="Track your purchases" />
          {user.role === "admin" && (
            <MenuLink to="/admin" icon={LayoutDashboard} title="Admin Dashboard" note="Manage your store" accent />
          )}
        </div>

        {/* log out */}
        <div className="border-t border-sand-light p-2">
          <button
            onClick={handleLogout}
            className="group/logout flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-200 hover:bg-red-50 hover:text-red-600"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-beige text-charcoal/70 transition-colors duration-200 group-hover/logout:bg-red-100 group-hover/logout:text-red-600">
              <LogOut size={17} className="transition-transform duration-200 group-hover/logout:translate-x-0.5" />
            </span>
            <span className="text-sm">Log out</span>
          </button>
        </div>
      </div>
    </div>
  </div>
) : (
  <Link to="/login" className="hidden p-2 transition hover:text-sand-dark sm:block" aria-label="Log in">
    <User size={20} />
  </Link>
)}

            {/* Cart */}
            <button onClick={handleCart} className="relative p-2 transition hover:text-sand-dark" aria-label="Open cart">
              <ShoppingBag size={20} />
              {count > 0 && (
                <motion.span
                  key={count}
                  initial={{ scale: 0.4 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 14 }}
                  className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-charcoal px-1 text-[10px] font-medium text-white"
                >
                  {count}
                </motion.span>
              )}
            </button>
          </div>
        </div>

        {/* Search panel */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-sand-light/60"
            >
              <form onSubmit={submitSearch} className="container-page flex items-center gap-4 py-4">
                <Search size={18} className="text-charcoal/50" />
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search for shirts, kurtas, dresses..."
                  className="flex-1 bg-transparent text-sm outline-none placeholder:text-charcoal/40"
                />
                <button className="text-xs uppercase tracking-widest hover:text-sand-dark">Search</button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile drawer: opens just below the navbar, so the hamburger stays visible as an X */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              style={{ top: headerH }}
              className="fixed inset-x-0 bottom-0 z-40 bg-charcoal/40 backdrop-blur-sm lg:hidden"
              onClick={() => setMobileOpen(false)}
            />

            <motion.aside
              key="drawer"
              variants={drawerVariants}
              initial="closed"
              animate="open"
              exit="closed"
              style={{ top: headerH }}
              aria-label="Menu"
              className="fixed bottom-0 left-0 z-40 w-[88%] max-w-sm overflow-hidden border-r border-sand-light bg-beige/95 shadow-soft backdrop-blur-xl lg:hidden"
            >
              {/* decorative circles */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -right-20 top-44 h-56 w-56 rounded-full bg-sand/15" />
                <div className="absolute -left-16 bottom-28 h-40 w-40 rounded-full bg-sand/10" />
              </div>

              <div className="relative h-full overflow-y-auto overscroll-contain">
                <div className="flex min-h-full flex-col pb-2">
                  {/* Greeting */}
                  <motion.div variants={itemVariants} className="px-6 pb-6 pt-8">
                    {user ? (
                      <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-charcoal font-display text-2xl text-sand ring-4 ring-sand/30">
                          {user.full_name?.[0]?.toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase tracking-luxe text-sand-dark">Welcome back</p>
                          <p className="truncate font-display text-2xl leading-tight">{user.full_name}</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-[10px] uppercase tracking-luxe text-sand-dark">Welcome to Funoon</p>
                        <p className="mt-2 font-display text-3xl leading-tight">
                          Dress with <span className="italic text-sand-dark">intention.</span>
                        </p>
                        <div className="mt-5 grid grid-cols-2 gap-3">
                          <Link to="/login" className="btn-primary !px-4 !py-3 !text-xs">Log in</Link>
                          <Link to="/register" className="btn-outline !px-4 !py-3 !text-xs">Sign up</Link>
                        </div>
                      </>
                    )}
                  </motion.div>

                  {/* Links */}
                  <nav className="px-6" aria-label="Mobile">
                    <motion.p variants={itemVariants} className="mb-2 text-[10px] uppercase tracking-luxe text-charcoal/40">
                      Explore
                    </motion.p>
                    <ul>
                      {NAV_LINKS.map((l, i) => {
                        const active = isActive(l.to, location);
                        return (
                          <motion.li
                            key={l.label}
                            variants={itemVariants}
                            className="border-b border-sand-light/80 first:border-t"
                          >
                            <Link to={l.to} className="group flex items-center gap-4 py-4">
                              <span className={`w-6 text-xs tabular-nums ${active ? "text-sand-dark" : "text-charcoal/30"}`}>
                                {String(i + 1).padStart(2, "0")}
                              </span>
                              <span className="flex-1">
                                <span className="block font-display text-2xl leading-none transition-transform duration-300 group-hover:translate-x-1">
                                  {l.label}
                                </span>
                                <span className="mt-1.5 block text-xs text-charcoal/50">{l.note}</span>
                              </span>
                              {active ? (
                                <span className="h-2 w-2 rounded-full bg-sand-dark" />
                              ) : (
                                <ArrowUpRight
                                  size={18}
                                  className="text-charcoal/30 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-sand-dark"
                                />
                              )}
                            </Link>
                          </motion.li>
                        );
                      })}
                    </ul>
                  </nav>

                  {/* AI promo card */}
                  <motion.div variants={itemVariants} className="px-6 pt-6">
                    <Link to="/shop" className="group relative block overflow-hidden bg-charcoal p-5 text-white">
                      <span className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-sand/20 transition-transform duration-500 group-hover:scale-150" />
                      <Sparkles size={20} className="relative text-sand" />
                      <p className="relative mt-3 font-display text-xl leading-snug">Find your perfect fit</p>
                      <p className="relative mt-1 text-xs leading-relaxed text-white/60">
                        Our AI Size Advisor and Virtual Try-On help you shop with confidence.
                      </p>
                      <span className="relative mt-4 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-sand">
                        Explore
                        <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                    </Link>
                  </motion.div>

                  {/* Account */}
                  {user && (
                    <motion.div variants={itemVariants} className="px-6 pt-6">
                      <p className="mb-2 text-[10px] uppercase tracking-luxe text-charcoal/40">Account</p>
                      <div className="grid gap-1 text-sm">
                        <Link to="/account" className="flex items-center gap-3 px-3 py-2.5 transition hover:bg-white">
                          <User size={16} /> My Account
                        </Link>
                        <Link to="/account?tab=orders" className="flex items-center gap-3 px-3 py-2.5 transition hover:bg-white">
                          <Package size={16} /> My Orders
                        </Link>
                        {user.role === "admin" && (
                          <Link to="/admin" className="flex items-center gap-3 px-3 py-2.5 text-sand-dark transition hover:bg-white">
                            <LayoutDashboard size={16} /> Admin Dashboard
                          </Link>
                        )}
                        <button
                          onClick={handleLogout}
                          className="group flex items-center gap-3 px-3 py-2.5 text-left transition-colors duration-200 hover:bg-red-50 hover:text-red-600"
                        >
                          <LogOut size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
                          Log out
                        </button>
                      </div>
                    </motion.div>
                  )}

                  {/* Footer */}
                  <motion.div variants={itemVariants} className="mt-auto px-6 pb-8 pt-8">
                    <div className="space-y-2 border-t border-sand-light pt-5 text-xs text-charcoal/60">
                      <p className="flex items-center gap-2"><Phone size={13} className="text-sand-dark" /> +92 300 0000000</p>
                      <p className="flex items-center gap-2"><Mail size={13} className="text-sand-dark" /> hello@funoon.com</p>
                    </div>
                    <div className="mt-4 flex items-center gap-4 text-charcoal/60">
                      <a href="#" aria-label="Instagram" className="transition hover:text-sand-dark"><FaInstagram size={18} /></a>
<a href="#" aria-label="Facebook" className="transition hover:text-sand-dark"><FaFacebookF size={18} /></a>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}