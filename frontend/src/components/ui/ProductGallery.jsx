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

// ---------- the big photo on the product page (shown whole, never cropped) ----------
function Stage({ images, index, onIndex, name, onOpen }) {
  const start = useRef(null);
  const swiped = useRef(false);
  const multiple = images.length > 1;
  const current = images[index] || images[0];

  const go = (d) => onIndex((index + d + images.length) % images.length);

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
    <div data-flat className="relative min-h-[50vh] w-full overflow-hidden bg-sand-light">
      <button
        type="button"
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (start.current = null)}
        aria-label="View photo full screen"
        style={{ touchAction: "pan-y" }}
        className="block w-full cursor-zoom-in select-none outline-none"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.img
            key={current.url}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            src={cdn(current.url, 1600)}
            alt={current.alt_text || name}
            draggable={false}
            className="block h-auto w-full"
          />
        </AnimatePresence>
      </button>

      {multiple && (
        <>
          <button
            type="button" onClick={() => go(-1)} aria-label="Previous image" style={glow}
            className={`${iconBtn} absolute left-3 top-1/2 z-10 h-10 w-10 -translate-y-1/2 hover:-translate-x-1 sm:left-6`}
          >
            <ArrowLeft className="h-5 w-5 md:h-7 md:w-7 lg:h-8 lg:w-8" strokeWidth={1.25} />
          </button>
          <button
            type="button" onClick={() => go(1)} aria-label="Next image" style={glow}
            className={`${iconBtn} absolute right-3 top-1/2 z-10 h-10 w-10 -translate-y-1/2 hover:translate-x-1 sm:right-6`}
          >
            <ArrowRight className="h-5 w-5 md:h-7 md:w-7 lg:h-8 lg:w-8" strokeWidth={1.25} />
          </button>
        </>
      )}
    </div>
  );
}

// ---------- the row of small photos under the big one ----------
function Thumbs({ images, index, onIndex }) {
  if (images.length < 2) return null;
  return (
    <div className="px-3 py-4 sm:px-0">
      <div className="mx-auto flex w-max max-w-full gap-2 overflow-x-auto">
        {images.map((img, i) => (
          <button
            key={img.id ?? img.url}
            type="button"
            onClick={() => onIndex(i)}
            aria-label={`Show photo ${i + 1}`}
            aria-current={i === index}
            className={`w-[62px] shrink-0 overflow-hidden border bg-sand-light transition sm:w-[78px] ${
              i === index ? "border-charcoal" : "border-transparent opacity-90 hover:opacity-100"
            }`}
          >
            <img src={cdn(img.url, 200)} alt="" draggable={false} className="aspect-[2/3] w-full object-cover object-top" />
          </button>
        ))}
      </div>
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
  const safeIndex = Math.min(index, list.length - 1);

  return (
    <>
      <div className="lg:self-start">
        <Stage images={list} index={safeIndex} onIndex={setIndex} name={name} onOpen={() => setOpen(true)} />
        <Thumbs images={list} index={safeIndex} onIndex={setIndex} />
      </div>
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