import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { Search, ShoppingBag, User, Menu, X, LogOut, Package, LayoutDashboard } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useCartStore, selectCartCount } from "../../store/cartStore";
import { useUiStore } from "../../store/uiStore";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/shop?category=men", label: "Men" },
  { to: "/shop?category=women", label: "Women" },
  { to: "/shop?category=accessories", label: "Accessories" },
];

const linkClass =
  "relative text-xs uppercase tracking-widest after:absolute after:left-0 after:-bottom-1 after:h-px after:w-0 after:bg-charcoal after:transition-all hover:after:w-full";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState("");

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
    <header className="sticky top-0 z-40">
      {/* Announcement bar */}
      <div className="bg-charcoal text-center text-[11px] uppercase tracking-widest text-sand py-2 px-4">
        Free shipping on orders over Rs. 10,000 · Cash on delivery available
      </div>

      <div className="bg-beige/90 backdrop-blur border-b border-sand-light">
        <div className="container-page flex h-16 items-center">
          {/* Left */}
          <div className="flex flex-1 items-center">
            <button
              className="lg:hidden -ml-2 p-2"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>
            <nav className="hidden lg:flex items-center gap-8">
              {NAV_LINKS.map((l) => (
                <Link key={l.label} to={l.to} className={linkClass}>
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Logo */}
          <Link to="/" className="font-display text-2xl md:text-3xl tracking-luxe uppercase">
            Funoon
          </Link>

          {/* Right */}
          <div className="flex flex-1 items-center justify-end gap-1 sm:gap-3">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              className="p-2 hover:text-sand-dark transition"
              aria-label="Search"
            >
              {searchOpen ? <X size={20} /> : <Search size={20} />}
            </button>

            {/* Account */}
            {user ? (
              <div className="group relative hidden sm:block">
                <button className="flex items-center gap-2 p-2 hover:text-sand-dark transition" aria-label="Account">
                  <User size={20} />
                  <span className="hidden xl:inline text-xs uppercase tracking-widest">{firstName}</span>
                </button>
                <div className="invisible absolute right-0 top-full pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="w-56 bg-white shadow-soft border border-sand-light py-2 text-sm">
                    <p className="px-4 py-2 text-xs text-charcoal/50 truncate">{user.email}</p>
                    <Link to="/account" className="flex items-center gap-3 px-4 py-2.5 hover:bg-beige">
                      <User size={16} /> My Account
                    </Link>
                    <Link to="/account?tab=orders" className="flex items-center gap-3 px-4 py-2.5 hover:bg-beige">
                      <Package size={16} /> My Orders
                    </Link>
                    {user.role === "admin" && (
                      <Link to="/admin" className="flex items-center gap-3 px-4 py-2.5 hover:bg-beige text-sand-dark">
                        <LayoutDashboard size={16} /> Admin Dashboard
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 px-4 py-2.5 hover:bg-beige border-t border-sand-light mt-1"
                    >
                      <LogOut size={16} /> Log out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <Link to="/login" className="hidden sm:block p-2 hover:text-sand-dark transition" aria-label="Log in">
                <User size={20} />
              </Link>
            )}

            {/* Cart */}
            <button onClick={openCart} className="relative p-2 hover:text-sand-dark transition" aria-label="Open cart">
              <ShoppingBag size={20} />
              {count > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-charcoal px-1 text-[10px] font-medium text-white">
                  {count}
                </span>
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
              className="overflow-hidden border-t border-sand-light"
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

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-charcoal/60"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed left-0 top-0 z-50 flex h-full w-80 max-w-[85%] flex-col bg-beige p-6"
            >
              <div className="mb-8 flex items-center justify-between">
                <span className="font-display text-2xl tracking-luxe uppercase">Funoon</span>
                <button onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <X size={22} />
                </button>
              </div>

              <nav className="flex flex-col gap-5 font-display text-2xl">
                {NAV_LINKS.map((l) => (
                  <Link key={l.label} to={l.to}>{l.label}</Link>
                ))}
              </nav>

              <div className="mt-auto border-t border-sand-light pt-6 text-sm">
                {user ? (
                  <div className="flex flex-col gap-3">
                    <p className="text-charcoal/50 text-xs truncate">Signed in as {user.email}</p>
                    <Link to="/account">My Account</Link>
                    <Link to="/account?tab=orders">My Orders</Link>
                    {user.role === "admin" && <Link to="/admin" className="text-sand-dark">Admin Dashboard</Link>}
                    <button onClick={handleLogout} className="text-left">Log out</button>
                  </div>
                ) : (
                  <div className="flex gap-3">
                    <Link to="/login" className="btn-primary flex-1 !px-4">Log in</Link>
                    <Link to="/register" className="btn-outline flex-1 !px-4">Sign up</Link>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}