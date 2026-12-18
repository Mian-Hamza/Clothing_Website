import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Ruler, ShieldCheck, Sparkles, Truck } from "lucide-react";

// Simple line drawings of garments (100 x 100 units)
const GARMENTS = {
  shirt: {
    body: "M35 12 L12 24 L20 40 L30 35 L30 88 L70 88 L70 35 L80 40 L88 24 L65 12 Q50 24 35 12 Z",
    detail: "M35 12 L44 27 L50 21 L56 27 L65 12 M50 21 V88",
  },
  kurta: {
    body: "M36 10 L14 22 L21 48 L31 43 L28 94 L72 94 L69 43 L79 48 L86 22 L64 10 Q50 21 36 10 Z",
    detail: "M50 19 V60",
  },
  vest: {
    body: "M32 12 L25 46 L29 90 H71 L75 46 L68 12 L58 12 L50 36 L42 12 Z",
    detail: "M50 36 V90 M50 52h.01 M50 66h.01 M50 80h.01",
  },
  dress: {
    body: "M40 10 L36 30 L30 46 L14 92 H86 L70 46 L64 30 L60 10 Q50 24 40 10 Z",
    detail: "M30 46 H70",
  },
  jacket: {
    body: "M36 11 L11 24 L15 74 L27 72 L27 92 L73 92 L73 72 L85 74 L89 24 L64 11 L50 30 Z",
    detail: "M36 11 L50 50 L64 11 M50 50 V92 M50 62h.01 M50 76h.01 M33 78 h10 M57 78 h10",
  },
  hoodie: {
    body: "M34 18 L10 31 L14 72 L26 70 L26 90 L74 90 L74 70 L86 72 L90 31 L66 18 Q50 40 34 18 Z",
    detail: "M34 18 C32 2 68 2 66 18 M42 34 V50 M58 34 V50 M30 68 H70 M30 68 L27 90 M70 68 L73 90",
  },
  tee: {
    body: "M36 12 L12 26 L22 42 L30 37 L30 88 L70 88 L70 37 L78 42 L88 26 L64 12 Q50 24 36 12 Z",
    detail: "M38 13 Q50 28 62 13",
  },
  coat: {
    body: "M36 10 L11 22 L15 80 L28 78 L28 94 L72 94 L72 78 L85 80 L89 22 L64 10 L50 30 Z",
    detail: "M36 10 L50 54 L64 10 M50 54 V94 M44 64h.01 M44 78h.01 M56 64h.01 M56 78h.01",
  },
  trousers: {
    body: "M30 10 H70 L75 92 H54 L50 40 L46 92 H25 Z",
    detail: "M30 19 H70 M50 19 V40",
  },
};

const HOOK = "M50 24 V19 C50 12 59 12 59 6.5 C59 2 52.5 1 50 5";
const BAR = "M50 24 L8 46 Q4 49 8 51 H92 Q96 49 92 46 Z";

const svgProps = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

function GarmentPaths({ name }) {
  const g = GARMENTS[name];
  return (
    <>
      <path d={g.body} fill="currentColor" fillOpacity="0.07" />
      <path d={g.detail} />
    </>
  );
}

// A floating garment (or a hanger on its own)
function Floating({ name, size }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} strokeWidth="1.5" {...svgProps}>
      {name === "hanger" ? (
        <g transform="translate(0 20)">
          <path d={HOOK} />
          <path d={BAR} />
        </g>
      ) : (
        <GarmentPaths name={name} />
      )}
    </svg>
  );
}

// A garment on a hanger, swinging from the rail
// Garment pictures live in /public/clothes (name-sand.png and name-white.png).
// "fit" is how wide the garment is compared with its hanger.
const CLOTHES = {
  "hoodie-a": { fit: 0.8 },
  jacket: { fit: 0.84 },
  tshirt: { fit: 0.78 },
  "hoodie-b": { fit: 0.82 },
};

// A garment picture on a hanger, swinging from the rail
function Hanging({ name, shade, width }) {
  return (
    <div style={{ width }}>
      <svg viewBox="0 0 100 56" width={width} strokeWidth="1.6" {...svgProps}>
        <path d={HOOK} />
        <path d={BAR} />
      </svg>
      <img
        src={`/clothes/${name}-${shade}.png`}
        alt=""
        draggable="false"
        className="relative mx-auto block h-auto"
        style={{ width: width * CLOTHES[name].fit, marginTop: -0.26 * width }}
      />
    </div>
  );
}

// Garments that travel along the rail, one after another (the list repeats seamlessly)
const RAIL = [
  { g: "hoodie-a", shade: "sand", w: 96, dur: "5.6s", delay: "-1.2s", from: "-5deg", to: "4deg" },
  { g: "jacket", shade: "white", w: 98, dur: "6.4s", delay: "-3s", from: "4deg", to: "-5deg" },
  { g: "tshirt", shade: "sand", w: 90, dur: "5.2s", delay: "-0.4s", from: "-4deg", to: "5deg" },
  { g: "hoodie-b", shade: "white", w: 96, dur: "6.8s", delay: "-2.2s", from: "5deg", to: "-4deg" },
  { g: "tshirt", shade: "sand", w: 88, dur: "5.9s", delay: "-4s", from: "-4deg", to: "5deg" },
  { g: "jacket", shade: "white", w: 98, dur: "6.1s", delay: "-1.7s", from: "4deg", to: "-5deg" },
  { g: "hoodie-a", shade: "sand", w: 94, dur: "6.6s", delay: "-2.8s", from: "-5deg", to: "4deg" },
  { g: "hoodie-b", shade: "white", w: 96, dur: "5.4s", delay: "-0.9s", from: "5deg", to: "-4deg" },
  { g: "jacket", shade: "sand", w: 96, dur: "6.2s", delay: "-3.6s", from: "-4deg", to: "5deg" },
  { g: "tshirt", shade: "white", w: 90, dur: "5.8s", delay: "-2s", from: "4deg", to: "-5deg" },
];
const SLOT = 150; // px of rail per garment
const RAIL_SECONDS = 45; // time for the rail to move one full set

const DRIFTERS = [
  { g: "dress", left: "6%", size: 74, dur: 34, delay: -6, r0: -14, r1: 18, sway: 34, o: 0.16 },
  { g: "hoodie", left: "22%", size: 58, dur: 28, delay: -19, r0: 10, r1: -16, sway: -26, o: 0.13 },
  { g: "shirt", left: "40%", size: 66, dur: 31, delay: -11, r0: -8, r1: 14, sway: 30, o: 0.15 },
  { g: "jacket", left: "58%", size: 52, dur: 26, delay: -3, r0: 16, r1: -10, sway: -34, o: 0.13 },
  { g: "kurta", left: "74%", size: 70, dur: 36, delay: -22, r0: -12, r1: 12, sway: 28, o: 0.16 },
  { g: "hanger", left: "88%", size: 56, dur: 29, delay: -14, r0: 20, r1: -20, sway: -22, o: 0.14 },
  { g: "shirt", left: "14%", size: 44, dur: 40, delay: -28, r0: 6, r1: -12, sway: 24, o: 0.11 },
  { g: "dress", left: "64%", size: 46, dur: 38, delay: -31, r0: -18, r1: 10, sway: -30, o: 0.11 },
];

const TWINKLES = [
  { left: "8%", top: "34%", size: 4, delay: "0s" },
  { left: "27%", top: "46%", size: 3, delay: "-1.4s" },
  { left: "47%", top: "30%", size: 4, delay: "-2.1s" },
  { left: "63%", top: "52%", size: 3, delay: "-0.7s" },
  { left: "82%", top: "38%", size: 4, delay: "-2.8s" },
  { left: "92%", top: "60%", size: 3, delay: "-1.9s" },
  { left: "18%", top: "64%", size: 3, delay: "-3.2s" },
  { left: "74%", top: "70%", size: 4, delay: "-0.3s" },
];

const CHIPS = [
  { icon: Ruler, label: "AI size advisor" },
  { icon: Sparkles, label: "Virtual try-on" },
  { icon: Truck, label: "Cash on delivery" },
];

export default function AuthShell({
  title,
  subtitle,
  eyebrow,
  blurb = "Create an account to track orders, save your measurements and get perfect-fit recommendations from our AI size advisor.",
  children,
}) {
  const reduce = useReducedMotion();
    const railItems = (suffix) =>
    RAIL.map((r, i) => (
      <div key={`${suffix}${i}`} className="flex shrink-0 justify-center" style={{ width: SLOT }}>
        <div
          className={`hang-swing ${r.shade === "sand" ? "text-sand" : "text-white/70"}`}
          style={{ "--swing-dur": r.dur, "--swing-delay": r.delay, "--swing-from": r.from, "--swing-to": r.to }}
        >
          <Hanging name={r.g} shade={r.shade} width={r.w} />
        </div>
      </div>
    ));

  return (
    <div className="grid min-h-[calc(100vh-110px)] md:grid-cols-2">
      {/* ---------- Animated brand panel ---------- */}
      <div
        className="relative hidden flex-col overflow-hidden p-12 text-white md:flex md:min-h-[640px]"
        style={{ background: "radial-gradient(120% 80% at 50% 0%, #2b2924 0%, #171717 60%)" }}
      >
        {/* soft background circles */}
        <div className="animate-float absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sand/10" style={{ "--float": "16px", "--dur": "9s" }} />
        <div className="animate-float absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-sand/10" style={{ "--float": "20px", "--dur": "11s", "--delay": "-4s" }} />

        {/* twinkling lights */}
        {TWINKLES.map((t, i) => (
          <span
            key={i}
            className="twinkle absolute rounded-full bg-sand"
            style={{ left: t.left, top: t.top, width: t.size, height: t.size, "--delay": t.delay, "--dur": `${3 + (i % 3)}s` }}
          />
        ))}

        {/* garments drifting upward */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden text-sand" aria-hidden="true">
          {DRIFTERS.map((d, i) => (
            <div
              key={i}
              className="drift absolute"
              style={{
                left: d.left,
                bottom: -110,
                "--dur": `${d.dur}s`,
                "--delay": `${d.delay}s`,
                "--r0": `${d.r0}deg`,
                "--r1": `${d.r1}deg`,
                "--sway": `${d.sway}px`,
                "--o": d.o,
              }}
            >
              <Floating name={d.g} size={d.size} />
            </div>
          ))}
        </div>

        {/* the clothes rail: garments glide along it, one after another */}
        <div className="pointer-events-none absolute inset-x-0 top-28" aria-hidden="true">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sand/60 to-transparent" />
          <div
            className="overflow-hidden"
            style={{
              WebkitMaskImage: "linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)",
              maskImage: "linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent)",
            }}
          >
            <motion.div
              className="flex w-max"
              animate={reduce ? undefined : { x: [0, -SLOT * RAIL.length] }}
              transition={{ duration: RAIL_SECONDS, ease: "linear", repeat: Infinity }}
            >
              {railItems("a")}
              {railItems("b")}
            </motion.div>
          </div>
        </div>

        <Link to="/" aria-label="Funoon home" className="relative block w-fit">
          <img src="/funoon-logo-white.png" alt="Funoon" className="h-10 w-auto" />
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="relative mt-auto"
        >
          <p className="font-display text-4xl leading-snug lg:text-5xl">
            Dress with <span className="text-shine italic">intention.</span>
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/60">{blurb}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {CHIPS.map(({ icon: Icon, label }) => (
              <span
                key={label}
                className="flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] text-white/70 backdrop-blur"
              >
                <Icon size={13} className="text-sand" /> {label}
              </span>
            ))}
          </div>
        </motion.div>

        
      </div>

      {/* ---------- Form panel ---------- */}
      <div className="relative flex items-center justify-center overflow-hidden px-6 py-16">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sand/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-sand-light/70 blur-3xl" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-md"
        >
          <Link to="/" aria-label="Funoon home" className="mb-8 block w-fit md:hidden">
            <img src="/funoon-logo-black.png" alt="Funoon" className="h-8 w-auto" />
          </Link>
          {eyebrow && <p className="mb-3 text-xs uppercase tracking-luxe text-sand-dark">{eyebrow}</p>}
          <h1 className="font-display text-4xl md:text-5xl">{title}</h1>
          <span className="mb-4 mt-4 block h-px w-12 bg-sand" />
          <p className="mb-8 text-sm text-charcoal/60">{subtitle}</p>
          {children}
          <p className="mt-10 flex items-center justify-center gap-2 text-xs text-charcoal/50">
            <ShieldCheck size={14} className="text-sand-dark" /> Your password is stored securely and never shared.
          </p>
        </motion.div>
      </div>
    </div>
  );
}