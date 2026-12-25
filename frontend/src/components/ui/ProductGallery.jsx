import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { cdn } from "../../utils/cdn";

const FALLBACK = "https://placehold.co/800x1000/E3D5C3/171717?text=Funoon";
const SWIPE_PX = 50;

// Charcoal line icons with a soft white glow: readable on any photo, with no button background
const glow = { filter: "drop-shadow(0 0 3px rgba(255,255,255,.95)) drop-shadow(0 0 8px rgba(255,255,255,.7))" };
const iconBtn =
  "flex items-center justify-center text-charcoal transition-transform duration-200 focus-visible:outline-none";

const slide = {
  enter: (d) => ({ x: d * 60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (d) => ({ x: d * -60, opacity: 0 }),
};

// ---------- the big photo on the product page ----------
function Stage({ images, index, onIndex, name, onOpen, top }) {
  const [dir, setDir] = useState(1);
  const start = useRef(null);
  const swiped = useRef(false);
  const multiple = images.length > 1;
  const current = images[index] || images[0];

  const go = (d) => {
    setDir(d);
    onIndex((index + d + images.length) % images.length);
  };

  const onPointerDown = (e) => {
    start.current = { x: e.clientX, y: e.clientY };
    swiped.current = false;
  };
  const onPointerUp = (e) => {
    const s = start.current;
    start.current = null;
    if (!s || !multiple) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      swiped.current = true;
      go(dx < 0 ? 1 : -1);
    }
  };
  const onClick = () => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    onOpen();
  };

  return (
    <div
      data-flat
      style={{ "--gtop": `${top}px` }}
      className="relative aspect-[4/5] max-h-[85vh] w-full overflow-hidden bg-sand-light lg:sticky lg:top-[var(--gtop)] lg:aspect-auto lg:h-[calc(100vh_-_var(--gtop))] lg:max-h-none lg:self-start"
    >
      <button
        type="button"
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
        aria-label="View photo full screen"
        style={{ touchAction: "pan-y" }}
        className="absolute inset-0 block cursor-zoom-in select-none outline-none"
      >
        <AnimatePresence initial={false} custom={dir}>
          <motion.img
            key={current.url}
            custom={dir}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            src={cdn(current.url, 1600)}
            alt={current.alt_text || name}
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover object-top"
          />
        </AnimatePresence>
      </button>

      {multiple && (
        <>
          <button
            type="button" onClick={() => go(-1)} aria-label="Previous image" style={glow}
            className={`${iconBtn} absolute bottom-[12%] left-3 z-10 h-10 w-10 hover:-translate-x-1 sm:left-6`}
          >
            <ArrowLeft className="h-5 w-5 md:h-7 md:w-7 lg:h-8 lg:w-8" strokeWidth={1.25} />
          </button>
          <button
            type="button" onClick={() => go(1)} aria-label="Next image" style={glow}
            className={`${iconBtn} absolute bottom-[12%] right-3 z-10 h-10 w-10 hover:translate-x-1 sm:right-6`}
          >
            <ArrowRight className="h-5 w-5 md:h-7 md:w-7 lg:h-8 lg:w-8" strokeWidth={1.25} />
          </button>
          <span
            style={glow}
            className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[11px] tracking-[0.3em] text-charcoal"
          >
            {index + 1} / {images.length}
          </span>
        </>
      )}
    </div>
  );
}

// ---------- the full-screen view ----------
function Lightbox({ images, startIndex, name, onClose }) {
  const scroller = useRef(null);
  const els = useRef([]);
  const settled = useRef(false);
  const activeRef = useRef(startIndex);
  const [active, setActive] = useState(startIndex);

  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const jump = useCallback(
    (i, smooth) => {
      const sc = scroller.current;
      const el = els.current[i];
      if (!sc || !el) return;
      sc.scrollTo({ top: el.offsetTop, behavior: smooth && !reduce ? "smooth" : "auto" });
    },
    [reduce]
  );

  // open on the photo that was clicked; stay on it while the other photos load above it
  useLayoutEffect(() => {
    jump(startIndex, false);
    scroller.current?.focus({ preventScroll: true });
    const t = setTimeout(() => (settled.current = true), 2000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // lock the page behind
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Esc closes, left/right arrows jump between photos
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose(activeRef.current);
      else if (e.key === "ArrowRight") jump(Math.min(images.length - 1, activeRef.current + 1), true);
      else if (e.key === "ArrowLeft") jump(Math.max(0, activeRef.current - 1), true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [images.length, jump, onClose]);

  const settle = () => (settled.current = true);
  const onImgLoad = () => {
    if (!settled.current) jump(startIndex, false);
  };

  // which photo is on screen decides the highlighted thumbnail
  const onScroll = () => {
    const sc = scroller.current;
    if (!sc) return;
    const probe = sc.scrollTop + sc.clientHeight * 0.35;
    let idx = 0;
    els.current.forEach((el, i) => {
      if (el && el.offsetTop <= probe) idx = i;
    });
    if (idx !== activeRef.current) {
      activeRef.current = idx;
      setActive(idx);
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`${name} photos`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[60] bg-charcoal"
    >
      <div
        ref={scroller}
        tabIndex={-1}
        onScroll={onScroll}
        onWheel={settle}
        onTouchStart={settle}
        onPointerDown={settle}
        className="relative h-full overflow-y-auto overscroll-contain outline-none"
      >
        {images.map((img, i) => (
          <div key={img.id ?? img.url} ref={(el) => (els.current[i] = el)}>
            <img
              src={cdn(img.url, 1600)}
              alt={img.alt_text || `${name} photo ${i + 1}`}
              onLoad={onImgLoad}
              draggable={false}
              className="block h-auto w-full"
            />
          </div>
        ))}
      </div>

      <button
        type="button" onClick={() => onClose(activeRef.current)} aria-label="Close" style={glow}
        className={`${iconBtn} fixed right-4 top-4 z-20 h-10 w-10 hover:rotate-90`}
      >
        <X size={26} strokeWidth={1.5} />
      </button>

      {images.length > 1 && (
        <div data-flat className="pointer-events-none fixed right-3 top-1/2 z-10 -translate-y-1/2 sm:right-5">
          <div className="pointer-events-auto flex max-h-[80vh] flex-col gap-2 overflow-y-auto p-1.5">
            {images.map((img, i) => (
              <button
                key={img.id ?? img.url}
                type="button"
                onClick={() => {
                  settled.current = true;
                  jump(i, true);
                }}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === active}
                className={`h-[70px] w-[56px] shrink-0 overflow-hidden bg-sand-light transition sm:h-[88px] sm:w-[70px] ${
                  i === active ? "ring-2 ring-charcoal ring-offset-2 ring-offset-white" : "opacity-80 hover:opacity-100"
                }`}
              >
                <img src={cdn(img.url, 160)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default function ProductGallery({ images, name }) {
  const list = images?.length ? images : [{ url: FALLBACK, alt_text: name }];
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState(100);
  const safeIndex = Math.min(index, list.length - 1);

  // the big photo sticks just below the site header
  useEffect(() => {
    const measure = () => {
      const h = document.querySelector("header")?.getBoundingClientRect().height;
      setTop(Math.round(h || 100));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  return (
    <>
      <Stage images={list} index={safeIndex} onIndex={setIndex} name={name} top={top} onOpen={() => setOpen(true)} />
      <AnimatePresence>
        {open && (
          <Lightbox
            key="lightbox"
            images={list}
            startIndex={safeIndex}
            name={name}
            onClose={(i) => {
              setIndex(i);
              setOpen(false);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}