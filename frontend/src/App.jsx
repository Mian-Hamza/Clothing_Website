import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Ruler, ShoppingBag } from "lucide-react";
import api from "./services/api";

export default function App() {
  const [status, setStatus] = useState("checking...");

  useEffect(() => {
    api
      .get("/health")
      .then((res) => setStatus(`Backend: ${res.data.status} | DB: ${res.data.database}`))
      .catch(() => setStatus("Backend not reachable"));
  }, []);

  return (
    <div className="min-h-screen bg-beige">
      {/* Hero */}
      <section className="bg-charcoal text-white">
        <div className="container-page py-28 text-center">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sand uppercase tracking-luxe text-xs mb-6"
          >
            Welcome to
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="font-display text-6xl md:text-8xl tracking-wide"
          >
            Funoon
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-6 text-white/70 max-w-xl mx-auto"
          >
            Timeless elegance, tailored for you.
          </motion.p>
          <div className="mt-10 flex justify-center gap-4">
            <button className="btn-sand">Shop Now</button>
            <button className="btn-outline !text-white !border-white hover:!bg-white hover:!text-charcoal">
              Explore
            </button>
          </div>
        </div>
      </section>

      {/* Feature teasers */}
      <section className="container-page py-20 grid gap-8 md:grid-cols-3">
        {[
          { icon: ShoppingBag, title: "Curated Collection", text: "Handpicked styles for every occasion." },
          { icon: Ruler, title: "AI Size Advisor", text: "Tell us your measurements, get your perfect size." },
          { icon: Sparkles, title: "Virtual Try-On", text: "See how it looks on you before you buy." },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="bg-white p-8 shadow-soft text-center">
            <Icon className="mx-auto text-sand-dark mb-4" size={32} />
            <h3 className="text-xl mb-2">{title}</h3>
            <p className="text-charcoal/70 text-sm">{text}</p>
          </div>
        ))}
      </section>

      <p className="text-center pb-10 text-xs text-charcoal/60">{status}</p>
    </div>
  );
}