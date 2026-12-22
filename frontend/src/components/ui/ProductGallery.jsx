import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, Minus, Maximize2, X } from "lucide-react";
import { cdn } from "../../utils/cdn";

const LEVELS = [1, 1.75, 2.5, 3.5];
const SWIPE_PX = 50;
const FALLBACK = "https://placehold.co/800x1000/E3D5C3/171717?text=Funoon";

const ctrl =
  "flex h-10 w-10 items-center justify-center rounded-full bg-white/85 text-charcoal shadow-soft backdrop-blur transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40";
const arrow = `${ctrl} absolute top-1/2 -translate-y-1/2 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100`;

function Viewer({ images, index, onIndex, name, fullscreen, onExpand, onClose }) {
  const [level, setLevel] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const boxRef = useRef(null);
  const imgRef = useRef(null);
  const drag = useRef(null);

  const zoom = LEVELS[level];
  const multiple = images.length > 1;
  const current = images[index] || images[0];

  // Every new image starts un-zoomed
  useEffect(() => {
    setLevel(0);
    setPos({ x: 0, y: 0 });
  }, [current?.url]);

  const go = useCallback(
    (dir) => onIndex((index + dir + images.length) % images.length),
    [index, images.length, onIndex]
  );

  // Stop the image from being dragged out of view
  const clampPos = useCallback((p, z) => {
    const box = boxRef.current;
    const img = imgRef.current;
    if (!box || !img) return { x: 0, y: 0 };
    const maxX = Math.max(0, (img.offsetWidth * z - box.clientWidth) / 2);
    const maxY = Math.max(0, (img.offsetHeight * z - box.clientHeight) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, p.x)),
      y: Math.min(maxY, Math.max(-maxY, p.y)),
    };
  }, []);

  // Change zoom level; `focus` ({x, y} in screen pixels) keeps that point under the cursor
  const zoomTo = useCallback(
    (nextLevel, focus) => {
      const lvl = Math.min(LEVELS.length - 1, Math.max(0, nextLevel));
      const z2 = LEVELS[lvl];
      if (lvl === 0) {
        setLevel(0);
        setPos({ x: 0, y: 0 });
        return;
      }
      let fx = 0;
      let fy = 0;
      if (focus && boxRef.current) {
        const r = boxRef.current.getBoundingClientRect();
        fx = focus.x - (r.left + r.width / 2);
        fy = focus.y - (r.top + r.height / 2);
      }
      const s = zoom;
      setPos(
        clampPos(
          { x: pos.x + ((s - z2) * (fx - pos.x)) / s, y: pos.y + ((s - z2) * (fy - pos.y)) / s },
          z2
        )
      );
      setLevel(lvl);
    },
    [zoom, pos, clampPos]
  );

  // Keyboard shortcuts in the fullscreen viewer
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
      else if (e.key === "ArrowRight" && multiple) go(1);
      else if (e.key === "ArrowLeft" && multiple) go(-1);
      else if (e.key === "+" || e.key === "=") zoomTo(level + 1);
      else if (e.key === "-") zoomTo(level - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen, multiple, go, zoomTo, level, onClose]);

  // ----- drag to pan (zoomed) or swipe to change image (not zoomed) -----
  const onPointerDown = (e) => {
    if (e.target.closest("[data-ctrl]")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, start: pos };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(zoom > 1);
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || zoom <= 1) return;
    setPos(clampPos({ x: d.start.x + (e.clientX - d.x), y: d.start.y + (e.clientY - d.y) }, zoom));
  };
  const onPointerUp = (e) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d || zoom !== 1 || !multiple) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  };
  const onDoubleClick = (e) => {
    if (e.target.closest("[data-ctrl]")) return;
    if (zoom > 1) zoomTo(0);
    else zoomTo(2, { x: e.clientX, y: e.clientY });
  };

  return (
    <div
      ref={boxRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
      style={{ touchAction: zoom > 1 ? "none" : "pan-y" }}
      className={`group relative select-none overflow-hidden ${
        fullscreen ? "h-full w-full" : "aspect-[4/5] bg-sand-light"
      } ${zoom > 1 ? (dragging ? "cursor-grabbing" : "cursor-grab") : ""}`}
    >
      <div
        className="flex h-full w-full items-center justify-center"
        style={{
          transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})`,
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

      {/* Previous / next */}
      {multiple && (
        <>
          <button data-ctrl onClick={() => go(-1)} aria-label="Previous image" className={`${arrow} left-3`}>
            <ChevronLeft size={20} />
          </button>
          <button data-ctrl onClick={() => go(1)} aria-label="Next image" className={`${arrow} right-3`}>
            <ChevronRight size={20} />
          </button>
        </>
      )}

      {/* Counter */}
      {multiple && (
        <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-white/85 px-3 py-1.5 text-xs tracking-widest backdrop-blur">
          {index + 1} / {images.length}
        </span>
      )}

      {/* Zoom controls */}
      <div data-ctrl className="absolute bottom-3 right-3 flex items-center gap-2">
        {zoom > 1 && (
          <span className="rounded-full bg-white/85 px-2.5 py-1.5 text-xs backdrop-blur">{Math.round(zoom * 100)}%</span>
        )}
        <button data-ctrl onClick={() => zoomTo(level - 1)} disabled={level === 0} aria-label="Zoom out" className={ctrl}>
          <Minus size={18} />
        </button>
        <button
          data-ctrl onClick={() => zoomTo(level + 1)} disabled={level === LEVELS.length - 1}
          aria-label="Zoom in" className={ctrl}
        >
          <Plus size={18} />
        </button>
        {!fullscreen && onExpand && (
          <button data-ctrl onClick={onExpand} aria-label="View fullscreen" className={ctrl}>
            <Maximize2 size={17} />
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

  // Lock page scroll while the fullscreen viewer is open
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
              <Viewer
                fullscreen images={list} index={safeIndex} onIndex={setIndex} name={name}
                onClose={() => setOpen(false)}
              />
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