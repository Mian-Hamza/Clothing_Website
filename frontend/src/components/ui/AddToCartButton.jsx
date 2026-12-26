import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimation, useReducedMotion } from "framer-motion";
import { ShoppingBag } from "lucide-react";

const SPARK_COLORS = ["#FFFFFF", "#E3D5C3", "#FDE68A", "#BBF7D0", "#C6AD91"];
const RESET_MS = 1800;

// onAdd() should add the item and return true, or return false when it can't (no size chosen, sold out...)
export default function AddToCartButton({ onAdd, label = "Add to cart", disabled = false, className = "" }) {
  const reduce = useReducedMotion();
  const controls = useAnimation();
  const [phase, setPhase] = useState("idle"); // idle | done
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  // fixed layout so the burst doesn't change on every render
  const sparks = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2 + (i % 2 ? 0.18 : -0.12);
        const dist = 34 + (i % 3) * 9;
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          dash: i % 2 === 1,
          rot: (angle * 180) / Math.PI,
          color: SPARK_COLORS[i % SPARK_COLORS.length],
          delay: 0.28 + (i % 4) * 0.025,
        };
      }),
    []
  );

  const click = () => {
    if (phase === "done" || disabled) return;
    if (onAdd() === false) {
      controls.start({ x: [0, -7, 7, -5, 5, 0], transition: { duration: 0.4 } });
      return;
    }
    setPhase("done");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPhase("idle"), RESET_MS);
  };

  return (
    <motion.button
      data-flat
      type="button"
      animate={controls}
      whileTap={{ scale: 0.97 }}
      onClick={click}
      disabled={disabled}
      className={`relative z-10 flex h-[52px] w-full items-center justify-center gap-2 text-sm uppercase tracking-widest text-white transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50 ${
        phase === "done" ? "bg-green-600" : "bg-charcoal hover:bg-sand hover:text-charcoal"
      } ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {phase === "idle" ? (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="flex items-center gap-2"
          >
            <ShoppingBag size={18} /> {label}
          </motion.span>
        ) : (
          <motion.span
            key="done"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="relative flex h-8 w-8 items-center justify-center"
          >
            <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none" aria-hidden="true">
              <g transform="rotate(-90 16 16)">
                <motion.circle
                  cx="16" cy="16" r="13" stroke="#fff" strokeWidth="2" strokeLinecap="round"
                  initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
                  transition={{ duration: 0.35, ease: "easeInOut" }}
                />
              </g>
              <motion.path
                d="M9.5 16.5 L14 21 L22.5 11.5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
                transition={{ delay: 0.25, duration: 0.3, ease: "easeOut" }}
              />
            </svg>

            {!reduce &&
              sparks.map((s, i) => (
                <motion.span
                  key={i}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2"
                  style={{
                    width: s.dash ? 9 : 5,
                    height: s.dash ? 2 : 5,
                    marginLeft: s.dash ? -4.5 : -2.5,
                    marginTop: s.dash ? -1 : -2.5,
                    borderRadius: 999,
                    background: s.color,
                    rotate: s.dash ? s.rot : 0,
                  }}
                  initial={{ x: 0, y: 0, opacity: 0, scale: 0.3 }}
                  animate={{ x: s.x, y: s.y, opacity: [0, 1, 1, 0], scale: [0.3, 1.1, 1, 0.4] }}
                  transition={{ delay: s.delay, duration: 0.75, ease: "easeOut", times: [0, 0.15, 0.7, 1] }}
                />
              ))}
          </motion.span>
        )}
      </AnimatePresence>
      <span className="sr-only" role="status">{phase === "done" ? "Added to cart" : ""}</span>
    </motion.button>
  );
}