import { useState } from "react";
import { NavLink, Link, Outlet, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { LayoutDashboard, Shirt, ClipboardList, Tags, BarChart3, Store, LogOut, Menu, X, Star } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import SoundToggle from "../ui/SoundToggle";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: ClipboardList },
  { to: "/admin/products", label: "Products", icon: Shirt },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/reports", label: "Reports", icon: BarChart3 },
    { to: "/admin/reviews", label: "Reviews", icon: Star },
];

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    toast.success("Logged out");
    navigate("/login");
  };

  const itemClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 text-sm transition ${
      isActive ? "bg-sand text-charcoal" : "text-white/70 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <div className="flex min-h-screen bg-beige">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-charcoal transition-transform lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-6">
          <Link to="/admin" className="font-display text-2xl tracking-luxe uppercase text-white">
            Funoon
          </Link>
          <button className="text-white lg:hidden" onClick={() => setOpen(false)} aria-label="Close sidebar">
            <X size={20} />
          </button>
        </div>

        <p className="px-6 pt-6 pb-2 text-[10px] uppercase tracking-luxe text-sand">Management</p>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={itemClass} onClick={() => setOpen(false)} data-round>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-3">
          <Link to="/" data-round className="flex items-center gap-3 px-4 py-3 text-sm text-white/70 hover:bg-white/10 hover:text-white">
            <Store size={18} /> View store
          </Link>
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 px-4 py-3 text-sm text-white/70 hover:bg-red-500/15 hover:text-red-400"
          >
            <LogOut size={18} /> Log out
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-charcoal/60 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-sand-light bg-white px-4 sm:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open sidebar">
            <Menu size={22} />
          </button>
          <p className="hidden text-sm text-charcoal/60 lg:block">Admin Dashboard</p>
          <div className="flex items-center gap-3">
            <SoundToggle />
            <div className="text-right">
              <p className="text-sm font-medium leading-tight">{user?.full_name}</p>
              <p className="text-xs text-charcoal/50">Administrator</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-charcoal text-sand font-display">
              {user?.full_name?.[0]?.toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8">
          <motion.div
  key={location.pathname}
  initial={{ opacity: 0, y: 8 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.25 }}
>
  <Outlet />
</motion.div>
        </main>
      </div>
    </div>
  );
}