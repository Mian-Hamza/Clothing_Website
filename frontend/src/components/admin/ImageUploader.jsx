
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { Upload, Star, ChevronLeft, ChevronRight } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import TrashButton from "../ui/TrashButton";

const TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/jxl"
];

const MAX_SIDE = 3000;

// JPEG XL files are decoded in the browser and converted to WEBP
// before uploading, so the backend does not need JXL support.
const isJxl = (f) =>
  f.type === "image/jxl" || /\.jxl$/i.test(f.name);

// Validate supported image formats, including files with an empty MIME type.
const okFile = (f) =>
  TYPES.includes(f.type) ||
  isJxl(f) ||
  (!f.type && /\.(avif|jxl)$/i.test(f.name));

const jxlToWebp = async (file) => {
  const { decode } = await import("@jsquash/jxl");
  const img = await decode(await file.arrayBuffer());

  if (!img) throw new Error("decode failed");

  const source = document.createElement("canvas");
  source.width = img.width;
  source.height = img.height;
  source.getContext("2d").putImageData(img, 0, 0);

  const scale = Math.min(
    1,
    MAX_SIDE / Math.max(img.width, img.height)
  );

  const out = document.createElement("canvas");
  out.width = Math.round(img.width * scale);
  out.height = Math.round(img.height * scale);

  const ctx = out.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, out.width, out.height);

  // Highest quality that still fits under the upload limit.
  let blob = null;

  for (const q of [0.95, 0.9, 0.85, 0.8, 0.7]) {
    blob = await new Promise((resolve) =>
      out.toBlob(resolve, "image/webp", q)
    );

    if (blob && blob.size <= 3.8 * 1024 * 1024) break;
  }

  if (!blob) throw new Error("encode failed");

  return new File(
    [blob],
    file.name.replace(/\.jxl$/i, "") + ".webp",
    { type: "image/webp" }
  );
};

// value: [{ url, color }]. The FIRST image is the main image
// (also used by AI try-on).
// colors: optional list of the product's colours,
// so each photo can be assigned to one.
export default function ImageUploader({
  value,
  onChange,
  max = 20,
  colors = [],
}) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef(null);

  const upload = async (fileList) => {
    const files = [...fileList].filter(okFile);
    if (!files.length) return toast.error("Choose JPG, PNG, WEBP ,JXL and AVIF images");

    if (!files.length) {
      return toast.error(
        "Choose JPG, PNG, WEBP, AVIF or JXL images"
      );
    }

    const room = max - value.length;

    if (room <= 0) {
      return toast.error(`You can add up to ${max} images`);
    }

    const picked = files.slice(0, Math.min(room, 6));

    setBusy(true);
    setProgress(0);

    let batch;

    try {
      // Convert JXL files to WEBP.
      // JPG, PNG, WEBP and AVIF are uploaded in their original formats.
      batch = await Promise.all(
        picked.map((f) => (isJxl(f) ? jxlToWebp(f) : f))
      );
    } catch (err) {
      setBusy(false);

      return toast.error(
        "Couldn't read that JXL image. Try exporting it as JPG, PNG or WEBP."
      );
    }

    if (batch.some((f) => f.size > 4 * 1024 * 1024)) {
      setBusy(false);
      return toast.error("Each image must be 4MB or smaller");
    }

    const fd = new FormData();
    batch.forEach((f) => fd.append("images", f));

    try {
      const { data } = await api.post("/uploads/products", fd, {
        onUploadProgress: (e) =>
          e.total &&
          setProgress(Math.round((e.loaded / e.total) * 100)),
      });

      onChange([
        ...value,
        ...data.images.map((i) => ({
          url: i.url,
          color: "",
        })),
      ]);

      if (files.length > picked.length) {
        toast("Some images were skipped (limit reached)");
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Upload failed"));
    } finally {
      setBusy(false);
    }
  };

  const move = (from, to) => {
    if (to < 0 || to >= value.length) return;

    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);

    onChange(next);
  };

  const setColor = (i, color) =>
    onChange(
      value.map((img, n) =>
        n === i ? { ...img, color } : img
      )
    );

  const iconBtn =
    "flex h-7 w-7 items-center justify-center transition hover:bg-white/20";

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        <AnimatePresence>
          {value.map((img, i) => {
            const options =
              img.color && !colors.includes(img.color)
                ? [...colors, img.color]
                : colors;

            return (
              <motion.div
                key={img.url}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
              >
                <div className="group relative aspect-[4/5] overflow-hidden bg-sand-light">
                  <img
                    src={img.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />

                  {i === 0 && (
                    <span className="absolute left-2 top-2 bg-charcoal px-2 py-0.5 text-[10px] uppercase tracking-widest text-white">
                      Main
                    </span>
                  )}

                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-charcoal/80 px-1 py-1 text-white">
                    <div className="flex">
                      <button
                        type="button"
                        className={iconBtn}
                        onClick={() => move(i, i - 1)}
                        disabled={i === 0}
                        aria-label="Move left"
                      >
                        <ChevronLeft size={15} />
                      </button>

                      <button
                        type="button"
                        className={iconBtn}
                        onClick={() => move(i, i + 1)}
                        disabled={i === value.length - 1}
                        aria-label="Move right"
                      >
                        <ChevronRight size={15} />
                      </button>
                    </div>

                    <div className="flex">
                      {i !== 0 && (
                        <button
                          type="button"
                          className={iconBtn}
                          onClick={() => move(i, 0)}
                          aria-label="Make main"
                        >
                          <Star size={15} />
                        </button>
                      )}

                      <TrashButton
                        tone="dark"
                        box="h-7 w-7"
                        size={15}
                        label="Remove image"
                        onClick={() =>
                          onChange(
                            value.filter((_, n) => n !== i)
                          )
                        }
                      />
                    </div>
                  </div>
                </div>

                {options.length > 0 && (
                  <select
                    value={img.color || ""}
                    onChange={(e) =>
                      setColor(i, e.target.value)
                    }
                    aria-label="Colour of this photo"
                    className="mt-2 w-full border border-sand-light bg-white px-2 py-1.5 text-xs focus:border-charcoal focus:outline-none"
                  >
                    <option value="">All colours</option>

                    {options.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {value.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              upload(e.dataTransfer.files);
            }}
            disabled={busy}
            className={`flex aspect-[4/5] flex-col items-center justify-center gap-2 border border-dashed text-xs text-charcoal/60 transition ${
              drag
                ? "border-charcoal bg-sand-light"
                : "border-sand-dark bg-white hover:bg-sand-light"
            }`}
          >
            <Upload size={22} />
            {busy ? `Uploading ${progress}%` : "Add images"}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif,image/jxl,.avif,.jxl"
        className="hidden"
        onChange={(e) => {
          upload(e.target.files);
          e.target.value = "";
        }}
      />

      <p className="mt-3 text-xs text-charcoal/50">
        The first image is the main image. For AI try-on, make it a
        clear front photo of the garment alone on a plain background.
        {colors.length > 0 &&
          ' Choose a colour under each photo to show it only when customers pick that colour; "All colours" photos show for every colour.'}
      </p>
    </div>
  );
}
