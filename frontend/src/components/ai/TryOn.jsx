import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { X, Sparkles, Upload, Download, AlertCircle, Camera } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { useAuthStore } from "../../store/authStore";

const MAX_MB = 10;
const POLL_MS = 3000;
const GIVE_UP_MS = 5 * 60 * 1000;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

const TIPS = [
  "Stand straight, facing the camera",
  "Show your upper body, arms visible",
  "Good light and a plain background",
  "Wear a fitted top, not a jacket or heavy layers",
];

export default function TryOn({ product, open, onClose }) {
  const user = useAuthStore((s) => s.user);
  const location = useLocation();
  const inputRef = useRef(null);

  const [phase, setPhase] = useState("form"); // form | working | done | error
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [jobId, setJobId] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [resultUrl, setResultUrl] = useState(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [error, setError] = useState("");

  // preview of the chosen photo
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // free the result image when it changes or the page closes
  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // poll the job while it runs (keeps running even if the drawer is closed)
  useEffect(() => {
    if (phase !== "working" || !jobId) return;
    let stopped = false;
    let timer;
    const started = Date.now();
    const clock = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);

    const poll = async () => {
      if (stopped) return;
      try {
        const { data } = await api.get(`/ai/tryon/${jobId}`);
        if (stopped) return;
        if (data.status === "completed" && data.has_image) {
          const img = await api.get(`/ai/tryon/${jobId}/image`, { responseType: "blob" });
          if (stopped) return;
          setResultUrl(URL.createObjectURL(img.data));
          setShowOriginal(false);
          setPhase("done");
          return;
        }
        if (data.status === "failed") {
          setError(data.error_message || "We couldn't create the preview. Please try again.");
          setPhase("error");
          return;
        }
      } catch {
        /* temporary network problem: keep trying */
      }
      if (Date.now() - started > GIVE_UP_MS) {
        setError("This is taking longer than expected. The free server may be busy, please try again later.");
        setPhase("error");
        return;
      }
      timer = setTimeout(poll, POLL_MS);
    };

    timer = setTimeout(poll, 2000);
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearInterval(clock);
    };
  }, [phase, jobId]);

  const choose = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!TYPES.includes(f.type)) return toast.error("Please choose a JPG, PNG or WEBP photo");
    if (f.size > MAX_MB * 1024 * 1024) return toast.error(`Photo must be under ${MAX_MB}MB`);
    setFile(f);
  };

  const submit = async () => {
    if (!file) return toast.error("Please choose a photo first");
    if (!consent) return toast.error("Please tick the consent box to continue");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      fd.append("product_id", String(product.id));
      fd.append("consent", "true");
      const { data } = await api.post("/ai/tryon", fd);
      setJobId(data.id);
      setElapsed(0);
      setPhase("working");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not start the try-on"), { duration: 5000 });
    } finally {
      setBusy(false);
    }
  };

  const again = (newPhoto) => {
    setPhase("form");
    setJobId(null);
    setResultUrl(null);
    setError("");
    if (newPhoto) setFile(null);
  };

  const shown = showOriginal ? preview : resultUrl;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-charcoal/60" onClick={onClose}
          />
          <motion.aside
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-beige shadow-soft"
          >
            <div className="flex items-center justify-between bg-charcoal px-6 py-5 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sand text-charcoal">
                  <Sparkles size={20} />
                </div>
                <div>
                  <p className="font-display text-lg leading-tight">Virtual Try-On</p>
                  <p className="max-w-[200px] truncate text-xs text-white/60">{product.name}</p>
                </div>
              </div>
              <button onClick={onClose} aria-label="Close"><X size={22} /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {/* Not logged in */}
              {!user && (
                <div className="py-16 text-center">
                  <Camera size={44} className="mx-auto mb-4 text-sand" />
                  <p className="font-display text-2xl">Log in to try this on</p>
                  <p className="mb-6 mt-2 text-sm text-charcoal/60">
                    Try-on uses your photo, so we need you to be signed in to keep it private.
                  </p>
                  <Link to="/login" state={{ from: location.pathname }} className="btn-primary">Log in</Link>
                </div>
              )}

              {/* Form */}
              {user && phase === "form" && (
                <div className="space-y-6">
                  <p className="text-sm text-charcoal/70">
                    Upload a photo of yourself and our AI will show how this piece could look on you.
                  </p>

                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="group relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden border border-dashed border-sand-dark bg-white transition hover:bg-sand-light"
                  >
                    {preview ? (
                      <>
                        <img src={preview} alt="Your photo" className="h-full w-full object-cover" />
                        <span className="absolute inset-x-0 bottom-0 bg-charcoal/80 py-2 text-xs uppercase tracking-widest text-white">
                          Change photo
                        </span>
                      </>
                    ) : (
                      <span className="flex flex-col items-center gap-3 text-charcoal/60">
                        <Upload size={32} />
                        <span className="text-sm">Click to choose a photo</span>
                        <span className="text-xs">JPG, PNG or WEBP, up to {MAX_MB}MB</span>
                      </span>
                    )}
                  </button>
                  <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={choose} />

                  <ul className="grid grid-cols-2 gap-2 text-xs text-charcoal/70">
                    {TIPS.map((t) => (
                      <li key={t} className="bg-white px-3 py-2">{t}</li>
                    ))}
                  </ul>

                  <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-charcoal/70">
                    <input
                      type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-charcoal"
                    />
                    <span>
                      I understand my photo is sent to a third-party AI server to create this preview. Funoon
                      deletes my original photo right after processing and removes the result after 7 days.
                    </span>
                  </label>

                  <button onClick={submit} disabled={busy || !file || !consent} className="btn-primary w-full disabled:opacity-50">
                    {busy ? "Uploading..." : "Create my preview"}
                  </button>
                </div>
              )}

              {/* Working */}
              {user && phase === "working" && (
                <div className="py-14 text-center">
                  <div className="mx-auto mb-6 h-14 w-14 animate-spin rounded-full border-2 border-sand-light border-t-charcoal" />
                  <p className="font-display text-2xl">Creating your preview</p>
                  <p className="mt-3 text-sm text-charcoal/60">
                    {elapsed < 15
                      ? "Preparing your photo..."
                      : "The AI is dressing you. This usually takes 30 to 90 seconds, and longer if the free server is busy."}
                  </p>
                  <p className="mt-4 text-xs uppercase tracking-widest text-charcoal/40">{elapsed}s</p>
                  <p className="mt-8 text-xs text-charcoal/50">
                    You can close this panel. Your preview keeps loading and will be here when you come back.
                  </p>
                </div>
              )}

              {/* Done */}
              {user && phase === "done" && resultUrl && (
                <div className="space-y-5">
                  <div className="aspect-[3/4] overflow-hidden bg-sand-light">
                    <img src={shown} alt={showOriginal ? "Your original photo" : "Try-on preview"} className="h-full w-full object-cover" />
                  </div>

                  <div data-flat className="grid grid-cols-2 border border-charcoal text-xs uppercase tracking-widest">
                    <button onClick={() => setShowOriginal(false)}
                      className={`py-2.5 ${!showOriginal ? "bg-charcoal text-white" : "bg-white"}`}>
                      With {product.name.split(" ")[0]}
                    </button>
                    <button onClick={() => setShowOriginal(true)} disabled={!preview}
                      className={`py-2.5 ${showOriginal ? "bg-charcoal text-white" : "bg-white"}`}>
                      Original
                    </button>
                  </div>

                  <p className="bg-white p-3 text-xs text-charcoal/60">
                    This is an AI-generated preview. Colour, fabric drape and fit are approximate. Use the Size
                    Advisor for sizing.
                  </p>

                  <div className="grid gap-3">
                    <a href={resultUrl} download="funoon-tryon.jpg" className="btn-primary"><Download size={16} /> Download</a>
                    <button onClick={() => again(true)} className="btn-outline">Try another photo</button>
                    <button onClick={onClose} className="text-xs uppercase tracking-widest text-charcoal/60 underline underline-offset-4">
                      Back to product
                    </button>
                  </div>
                </div>
              )}

              {/* Error */}
              {user && phase === "error" && (
                <div className="py-14 text-center">
                  <AlertCircle size={44} className="mx-auto mb-4 text-red-700" />
                  <p className="font-display text-2xl">Something went wrong</p>
                  <p className="mx-auto mb-8 mt-3 max-w-xs text-sm text-charcoal/70">{error}</p>
                  <div className="grid gap-3">
                    {file && <button onClick={() => again(false)} className="btn-primary">Try again with this photo</button>}
                    <button onClick={() => again(true)} className="btn-outline">Choose another photo</button>
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}