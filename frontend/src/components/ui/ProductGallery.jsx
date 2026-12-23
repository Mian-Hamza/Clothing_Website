import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, Minus, Maximize2, X } from "lucide-react";
import { cdn } from "../../utils/cdn";

const STEPS = [1, 1.75, 2.5, 3.5];
const MIN = 1;
const MAX = 4;
const SWIPE_PX = 50;
const FALLBACK = "https://placehold.co/800x1000/E3D5C3/171717?text=Funoon";

const base = "h-10 w-10 items-center justify-center rounded-full bg-white/85 text-charcoal shadow-soft backdrop-blur transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40";
const ctrl = `flex ${base}`;
const zoomBtn = `hidden md:flex ${base}`; // zoom buttons are for mouse users; phones pinch instead
const arrow =
  "absolute top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/70 text-charcoal shadow-soft backdrop-blur transition hover:bg-white md:h-10 md:w-10 md:bg-white/85 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100";

function Viewer({ images, index, onIndex, name, fullscreen, onExpand, onClose }) {
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const boxRef = useRef(null);
  const imgRef = useRef(null);
  const view = useRef({ scale: 1, pos: { x: 0, y: 0 } }); // always-current copy for gesture handlers
  const pointers = useRef(new Map());
  const gesture = useRef({ moved: false, multi: false, startX: 0, startY: 0, pinch: null, pan: null });
  const lastTap = useRef({ t: 0, x: 0, y: 0 });
  const touchZoomAt = useRef(0);

  const multiple = images.length > 1;
  const current = images[index] || images[0];

  const apply = useCallback((s, p) => {
    view.current = { scale: s, pos: p };
    setScale(s);
    setPos(p);
  }, []);

  const go = useCallback(
    (dir) => onIndex((index + dir + images.length) % images.length),
    [index, images.length, onIndex]
  );

  // every new image starts un-zoomed
  useEffect(() => {
    apply(1, { x: 0, y: 0 });
  }, [current?.url, apply]);

  // keep the image from being dragged out of view
  const clampPos = useCallback((p, s) => {
    const box = boxRef.current;
    const img = imgRef.current;
    if (!box || !img) return { x: 0, y: 0 };
    const maxX = Math.max(0, (img.offsetWidth * s - box.clientWidth) / 2);
    const maxY = Math.max(0, (img.offsetHeight * s - box.clientHeight) / 2);
    return { x: Math.min(maxX, Math.max(-maxX, p.x)), y: Math.min(maxY, Math.max(-maxY, p.y)) };
  }, []);

  // zoom to `next`, keeping the point under `focus` (screen coordinates) in place
  const zoomAbout = useCallback(
    (next, focus, basePos) => {
      const { scale: s, pos: p0 } = view.current;
      const z = Math.min(MAX, Math.max(MIN, next));
      if (z <= MIN + 0.001) return apply(1, { x: 0, y: 0 });
      const p = basePos || p0;
      let fx = 0;
      let fy = 0;
      if (focus && boxRef.current) {
        const r = boxRef.current.getBoundingClientRect();
        fx = focus.x - (r.left + r.width / 2);
        fy = focus.y - (r.top + r.height / 2);
      }
      const k = z / s;
      apply(z, clampPos({ x: fx - k * (fx - p.x), y: fy - k * (fy - p.y) }, z));
    },
    [apply, clampPos]
  );

  const zoomIn = () => {
    const next = STEPS.find((v) => v > view.current.scale + 0.01);
    if (next) zoomAbout(next);
  };
  const zoomOut = () => {
    const prev = [...STEPS].reverse().find((v) => v < view.current.scale - 0.01);
    zoomAbout(prev ?? 1);
  };

  // keyboard shortcuts in the fullscreen viewer
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
      else if (e.key === "ArrowRight" && multiple) go(1);
      else if (e.key === "ArrowLeft" && multiple) go(-1);
      else if (e.key === "+" || e.key === "=") zoomIn();
      else if (e.key === "-") zoomOut();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullscreen, multiple, go, onClose]);

  // ---------- touch and mouse gestures ----------
  const onPointerDown = (e) => {
    if (e.target.closest("[data-ctrl]")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;

    if (pointers.current.size === 1) {
      g.multi = false;
      g.moved = false;
      g.startX = e.clientX;
      g.startY = e.clientY;
      g.pinch = null;
      g.pan = { x: e.clientX, y: e.clientY, start: view.current.pos };
      setDragging(view.current.scale > 1);
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      g.multi = true;
      g.pan = null;
      g.pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
      setDragging(true);
    }
  };

  const onPointerMove = (e) => {
    const pt = pointers.current.get(e.pointerId);
    if (!pt) return;
    pt.x = e.clientX;
    pt.y = e.clientY;
    const g = gesture.current;
    if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) > 6) g.moved = true;

    // two fingers: pinch to zoom (and move with the fingers)
    if (pointers.current.size >= 2 && g.pinch) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const { scale: s, pos: p } = view.current;
      const panned = { x: p.x + (mid.x - g.pinch.mid.x), y: p.y + (mid.y - g.pinch.mid.y) };
      const ratio = dist / g.pinch.dist;
      g.pinch = { dist, mid };
      zoomAbout(s * ratio, mid, panned);
      return;
    }

    // one finger or mouse: drag to look around when zoomed
    if (g.pan && view.current.scale > 1) {
      apply(
        view.current.scale,
        clampPos(
          { x: g.pan.start.x + (e.clientX - g.pan.x), y: g.pan.start.y + (e.clientY - g.pan.y) },
          view.current.scale
        )
      );
    }
  };

  const endPointer = (e, cancelled) => {
    if (!pointers.current.delete(e.pointerId)) return;
    const g = gesture.current;

    if (pointers.current.size === 1) {
      // one finger lifted after a pinch: carry on panning with the other
      const [rest] = [...pointers.current.values()];
      g.pinch = null;
      g.pan = { x: rest.x, y: rest.y, start: view.current.pos };
      return;
    }
    if (pointers.current.size > 0) return;

    setDragging(false);
    const wasMulti = g.multi;
    g.pan = null;
    g.pinch = null;
    if (view.current.scale < 1.05) apply(1, { x: 0, y: 0 }); // snap back if barely zoomed
    if (cancelled || wasMulti) return;

    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;

    // swipe to change image
    if (view.current.scale === 1 && multiple && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? 1 : -1);
      return;
    }

    // double tap to zoom (touch)
    if (e.pointerType === "touch" && !g.moved) {
      const now = Date.now();
      const lt = lastTap.current;
      if (now - lt.t < 300 && Math.hypot(e.clientX - lt.x, e.clientY - lt.y) < 30) {
        touchZoomAt.current = now;
        lastTap.current = { t: 0, x: 0, y: 0 };
        if (view.current.scale > 1) apply(1, { x: 0, y: 0 });
        else zoomAbout(2.5, { x: e.clientX, y: e.clientY });
      } else {
        lastTap.current = { t: now, x: e.clientX, y: e.clientY };
      }
    }
  };

  // double click (mouse)
  const onDoubleClick = (e) => {
    if (e.target.closest("[data-ctrl]")) return;
    if (Date.now() - touchZoomAt.current < 600) return;
    if (view.current.scale > 1) apply(1, { x: 0, y: 0 });
    else zoomAbout(2.5, { x: e.clientX, y: e.clientY });
  };

  return (
    <div
      ref={boxRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endPointer(e, false)}
      onPointerCancel={(e) => endPointer(e, true)}
      onDoubleClick={onDoubleClick}
      style={{ touchAction: scale > 1 ? "none" : "pan-y" }}
      className={`group relative select-none overflow-hidden ${
        fullscreen ? "h-full w-full" : "aspect-[4/5] bg-sand-light"
      } ${scale > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : ""}`}
    >
      <div
        className="flex h-full w-full items-center justify-center"
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px) scale(${scale})`,
          transition: dragging ? "none" : "transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
          willChange: "transform",
        }}
      >
        <motion.img
          ref={imgRef}
          key={current.url}
          src={cdn(current.url, 1600)}
          alt={current.alt_text || name}
          draggable={false}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className={fullscreen ? "max-h-full max-w-full object-contain" : "h-full w-full object-cover"}
        />
      </div>

      {multiple && (
        <>
          <button data-ctrl onClick={() => go(-1)} aria-label="Previous image" className={`${arrow} left-2 md:left-3`}>
            <ChevronLeft className="h-4 w-4 md:h-5 md:w-5" />
          </button>
          <button data-ctrl onClick={() => go(1)} aria-label="Next image" className={`${arrow} right-2 md:right-3`}>
            <ChevronRight className="h-4 w-4 md:h-5 md:w-5" />
          </button>
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-white/85 px-2.5 py-1 text-[11px] tracking-widest backdrop-blur md:px-3 md:py-1.5 md:text-xs">
            {index + 1} / {images.length}
          </span>
        </>
      )}

      <div data-ctrl className="absolute bottom-3 right-3 flex items-center gap-2">
        {scale > 1.01 && (
          <span className="hidden rounded-full bg-white/85 px-2.5 py-1.5 text-xs backdrop-blur md:inline">
            {Math.round(scale * 100)}%
          </span>
        )}
        <button data-ctrl onClick={zoomOut} disabled={scale <= 1.01} aria-label="Zoom out" className={zoomBtn}>
          <Minus size={18} />
        </button>
        <button data-ctrl onClick={zoomIn} disabled={scale >= STEPS[STEPS.length - 1] - 0.01} aria-label="Zoom in" className={zoomBtn}>
          <Plus size={18} />
        </button>
        {!fullscreen && onExpand && (
          <button data-ctrl onClick={onExpand} aria-label="View fullscreen" className={`${ctrl} !h-9 !w-9 md:!h-10 md:!w-10`}>
            <Maximize2 size={16} />
          </button>
        )}
      </div>

      {fullscreen && (
        <button data-ctrl onClick={onClose} aria-label="Close" className={`${ctrl} absolute right-3 top-3`}>
          <X size={20} />
        </button>
      )}
    </div>
  );
}

export default function ProductGallery({ images, name }) {
  const list = images?.length ? images : [{ url: FALLBACK, alt_text: name }];
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const safeIndex = Math.min(index, list.length - 1);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const thumb = (img, i, size) => (
    <button
      key={img.id ?? img.url}
      onClick={() => setIndex(i)}
      aria-label={`Show image ${i + 1}`}
      className={`overflow-hidden border-2 transition ${size} ${
        i === safeIndex ? "border-charcoal" : "border-transparent opacity-60 hover:opacity-100"
      }`}
    >
      <img src={cdn(img.url, 200)} alt="" className="h-full w-full object-cover" />
    </button>
  );

  return (
    <div>
      <Viewer images={list} index={safeIndex} onIndex={setIndex} name={name} onExpand={() => setOpen(true)} />

      {list.length > 1 && (
        <div className="mt-4 grid grid-cols-5 gap-3">{list.map((img, i) => thumb(img, i, "aspect-[4/5]"))}</div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[60] flex flex-col bg-charcoal/95 backdrop-blur-sm"
          >
            <div className="min-h-0 flex-1 p-3 sm:p-8">
              <Viewer fullscreen images={list} index={safeIndex} onIndex={setIndex} name={name} onClose={() => setOpen(false)} />
            </div>
            {list.length > 1 && (
              <div className="flex justify-center gap-3 overflow-x-auto px-4 pb-5">
                {list.map((img, i) => thumb(img, i, "h-16 w-12 shrink-0"))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}