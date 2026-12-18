import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Mail, Phone, MapPin } from "lucide-react";
import { FaFacebookF, FaInstagram } from "react-icons/fa";

const shopLinks = [
  { to: "/shop", label: "All Products" },
  { to: "/shop?category=men", label: "Men" },
  { to: "/shop?category=women", label: "Women" },
  { to: "/shop?category=accessories", label: "Accessories" },
];

const helpLinks = [
  { to: "/account?tab=orders", label: "Track My Order" },
  { to: "/account", label: "My Account" },
  { to: "/shop", label: "Size Guide" },
  { to: "/shop", label: "Shipping & Returns" },
    { to: "/privacy", label: "Privacy Policy" },
];

export default function Footer() {
  const subscribe = (e) => {
    e.preventDefault();
    toast.success("Thanks for subscribing!");
    e.target.reset();
  };

  return (
    <footer className="bg-charcoal text-white">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <img src="/funoon-logo-white.png" alt="Funoon" className="h-12 w-auto" />
          <p className="mt-4 text-sm text-white/60 leading-relaxed">
            Timeless elegance, tailored for you. Designed with care, made to be worn and loved.
          </p>
          <div className="mt-6 flex gap-4 text-sand">
  <a href="#" aria-label="Instagram" className="hover:text-white transition"><FaInstagram size={20} /></a>
  <a href="#" aria-label="Facebook" className="hover:text-white transition"><FaFacebookF size={20} /></a>
</div>
        </div>

        <div>
          <h4 className="mb-5 text-xs uppercase tracking-luxe text-sand font-body">Shop</h4>
          <ul className="space-y-3 text-sm text-white/70">
            {shopLinks.map((l) => (
              <li key={l.label}><Link to={l.to} className="hover:text-white transition">{l.label}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="mb-5 text-xs uppercase tracking-luxe text-sand font-body">Help</h4>
          <ul className="space-y-3 text-sm text-white/70">
            {helpLinks.map((l) => (
              <li key={l.label}><Link to={l.to} className="hover:text-white transition">{l.label}</Link></li>
            ))}
          </ul>
          <ul className="mt-6 space-y-3 text-sm text-white/70">
            <li className="flex items-center gap-3"><Mail size={16} className="text-sand" /> hello@funoon.com</li>
            <li className="flex items-center gap-3"><Phone size={16} className="text-sand" /> +92 300 0000000</li>
            <li className="flex items-center gap-3"><MapPin size={16} className="text-sand" /> Lahore, Pakistan</li>
          </ul>
        </div>

        <div>
          <h4 className="mb-5 text-xs uppercase tracking-luxe text-sand font-body">Stay in the loop</h4>
          <p className="mb-4 text-sm text-white/60">New arrivals and exclusive offers, straight to your inbox.</p>
          <form data-flat onSubmit={subscribe} className="flex">
            <input
              type="email"
              required
              placeholder="Your email"
              className="min-w-0 flex-1 border border-white/20 bg-transparent px-4 py-3 text-sm placeholder:text-white/40 focus:border-sand focus:outline-none"
            />
            <button className="bg-sand px-5 text-xs uppercase tracking-widest text-charcoal hover:bg-white transition">
              Join
            </button>
          </form>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-6 text-xs text-white/40 sm:flex-row">
          <p className="flex items-center gap-1.5">
  <span>© {new Date().getFullYear()}</span>
  <img src="/funoon-logo-white.png" alt="Funoon" className="h-4 w-auto opacity-60" />
  <span>All rights reserved.</span>
</p>
          <p>Cash on delivery available across Pakistan</p>
        </div>
      </div>
    </footer>
  );
}