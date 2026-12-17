import { useSearchParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { User, Ruler, Package, Lock, LogOut } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import ProfileTab from "../components/account/ProfileTab";
import MeasurementsTab from "../components/account/MeasurementsTab";
import OrdersTab from "../components/account/OrdersTab";
import SecurityTab from "../components/account/SecurityTab";

const TABS = [
  { id: "profile", label: "Profile", icon: User, Component: ProfileTab },
  { id: "measurements", label: "My Measurements", icon: Ruler, Component: MeasurementsTab },
  { id: "orders", label: "My Orders", icon: Package, Component: OrdersTab },
  { id: "security", label: "Security", icon: Lock, Component: SecurityTab },
];

export default function Account() {
  const [params, setParams] = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const active = TABS.find((t) => t.id === params.get("tab")) || TABS[0];
  const ActiveTab = active.Component;

  const handleLogout = () => {
    logout();
    toast.success("Logged out");
    navigate("/");
  };

  return (
    <section className="container-page py-12">
      <div className="mb-10">
        <p className="mb-2 text-xs uppercase tracking-luxe text-sand-dark">My account</p>
        <h1 className="section-title">Hello, {user.full_name.split(" ")[0]}</h1>
      </div>

      <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
        <nav className="flex gap-2 overflow-x-auto lg:flex-col lg:gap-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => setParams({ tab: id })}
              className={`flex shrink-0 items-center gap-3 px-4 py-3 text-sm transition ${
                active.id === id ? "bg-charcoal text-white" : "bg-white hover:bg-sand-light"
              }`}>
              <Icon size={18} /> {label}
            </button>
          ))}
          <button onClick={handleLogout}
           className="group flex shrink-0 items-center gap-3 bg-white px-4 py-3 text-sm transition-colors duration-200 hover:bg-red-50 hover:text-red-600 lg:mt-4">
            <LogOut size={18} /> Log out
          </button>
        </nav>

        <div className="min-w-0 bg-white p-6 shadow-soft sm:p-8">
          <ActiveTab />
        </div>
      </div>
    </section>
  );
}