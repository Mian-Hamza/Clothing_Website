import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import toast from "react-hot-toast";
import { X, Send, Ruler, Bot, Check, HelpCircle } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import { useUnitStore } from "../../store/unitStore";
import { fmtMeasure } from "../../utils/units";
import UnitToggle from "../ui/UnitToggle";

const LABELS = {
  height: "Height", weight: "Weight", chest: "Chest", waist: "Waist", hip: "Hip",
  shoulder: "Shoulder", sleeve: "Sleeve", length: "Body length", inseam: "Inseam",
};

const GUIDE = [
  ["Chest", "Wrap the tape around the fullest part of your chest, under the arms. This is the full circle, not the width across."],
  ["Waist", "Around your natural waistline, the narrowest part of your torso."],
  ["Hip", "Around the fullest part of your hips."],
  ["Shoulder", "Across the back, from one shoulder edge to the other."],
  ["Sleeve", "From the shoulder edge down to your wrist."],
  ["Body length", "From the base of your neck down to where you want the garment to end."],
];

export default function SizeAdvisor({ product, open, onClose, onPickSize }) {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const unit = useUnitStore((s) => s.unit);
  const example = unit === "in" ? "chest 40, sleeve 25, length 29" : "chest 100, sleeve 64, length 73";
  const saved = user?.body_measurements || {};
  const hasSaved = Object.keys(saved).length > 0;

  const [messages, setMessages] = useState(() => [
    {
      role: "assistant",
      greeting: true,
      content: hasSaved
        ? `Hi! I found your saved measurements. Want me to recommend a size for the ${product.name} using them? You can also type new ones, like "${example}".`
        : `Hi! I'm the Funoon Size Advisor. Tell me your measurements in cm or inches, for example "${example}", and I'll find your best size for the ${product.name}.`,
    },
  ]);
  const [measurements, setMeasurements] = useState(saved);
  const [result, setResult] = useState(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy, open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const send = async (text) => {
    const msg = text.trim();
    if (!msg || busy) return;

    const history = messages
      .filter((m) => !m.greeting)
      .slice(-6)
      .map(({ role, content }) => ({ role, content }));

    setMessages((prev) => [...prev, { role: "user", content: msg }]);
    setInput("");
    setBusy(true);
    try {
      const { data } = await api.post("/ai/size-advice", {
        product_id: product.id,
        message: msg,
        history,
        measurements,
        unit,
      });
          if (!data.offtopic) {
        setMeasurements(data.measurements);
        setResult(data.result);
      }
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: getErrorMessage(err, "Sorry, I couldn't process that. Please try again.") },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const saveToAccount = async () => {
    try {
      await updateProfile({ body_measurements: measurements });
      toast.success("Measurements saved to your account");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save"));
    }
  };

  const entries = Object.entries(measurements);
  const changedFromSaved = user && JSON.stringify(measurements) !== JSON.stringify(saved);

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
            {/* Header */}
            <div className="flex items-center justify-between bg-charcoal px-6 py-5 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sand text-charcoal">
                  <Ruler size={20} />
                </div>
                <div>
                  <p className="font-display text-lg leading-tight">Size Advisor</p>
                  <p className="max-w-[200px] truncate text-xs text-white/60">{product.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <UnitToggle dark />
                <button onClick={onClose} aria-label="Close"><X size={22} /></button>
              </div>
            </div>

            {/* Captured measurements */}
            {entries.length > 0 && (
              <div className="border-b border-sand-light bg-white px-6 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  {entries.map(([k, v]) => (
                    <span key={k} className="bg-sand-light px-2.5 py-1 text-xs">
                      {LABELS[k] || k}: <b>{fmtMeasure(k, v, unit)}</b>
                    </span>
                  ))}
                  <button
                    onClick={() => { setMeasurements({}); setResult(null); }}
                    className="ml-1 text-xs text-charcoal/50 underline underline-offset-4"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}>
                  {m.role === "assistant" && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-charcoal text-sand">
                      <Bot size={16} />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] whitespace-pre-wrap px-4 py-3 text-sm leading-relaxed ${
                      m.role === "user" ? "bg-charcoal text-white" : "bg-white shadow-soft"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}

              {busy && (
                <div className="flex gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-charcoal text-sand">
                    <Bot size={16} />
                  </div>
                  <div className="flex items-center gap-1 bg-white px-4 py-3 shadow-soft">
                    {[0, 1, 2].map((d) => (
                      <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-sand-dark" style={{ animationDelay: `${d * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              )}

              {/* Recommendation card */}
              {result?.ready && !busy && (
                <div className="border border-sand bg-white p-5">
                  <p className="text-xs uppercase tracking-luxe text-sand-dark">Recommended size</p>
                  <p className="mt-1 font-display text-5xl">{result.recommended}</p>
                  <p className="mt-1 text-xs text-charcoal/60">
                    Confidence: {result.confidence}
                    {result.alternative && ` · Also close: ${result.alternative.size} (${result.alternative.direction})`}
                  </p>
                  {result.in_stock ? (
                    <button
                      onClick={() => onPickSize(result.recommended)}
                      className="btn-primary mt-4 w-full !py-3"
                    >
                      <Check size={16} /> Select size {result.recommended}
                    </button>
                  ) : (
                    <p className="mt-4 text-sm text-red-700">Size {result.recommended} is currently sold out.</p>
                  )}
                  {result.alternative && result.in_stock_sizes?.includes(result.alternative.size) && (
                    <button
                      onClick={() => onPickSize(result.alternative.size)}
                      className="btn-outline mt-2 w-full !py-2 !text-xs"
                    >
                      Select {result.alternative.size} instead
                    </button>
                  )}
                  {changedFromSaved && (
                    <button onClick={saveToAccount} className="mt-3 w-full text-xs underline underline-offset-4 text-charcoal/70">
                      Save these measurements to my account
                    </button>
                  )}
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            {/* How to measure */}
            <AnimatePresence>
              {guideOpen && (
                <motion.div
                  initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }}
                  className="overflow-hidden border-t border-sand-light bg-white"
                >
                  <ul className="max-h-52 space-y-2 overflow-y-auto px-6 py-4 text-xs text-charcoal/70">
                    {GUIDE.map(([t, d]) => (
                      <li key={t}><b className="text-charcoal">{t}:</b> {d}</li>
                    ))}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick actions */}
            <div className="flex flex-wrap gap-2 border-t border-sand-light px-6 pt-4">
              {hasSaved && (
                <button
                  disabled={busy}
                  onClick={() => send("Please recommend my size using my saved measurements.")}
                  className="border border-sand bg-white px-3 py-1.5 text-xs transition hover:bg-sand disabled:opacity-50"
                >
                  Use my saved measurements
                </button>
              )}
              <button
                onClick={() => setGuideOpen((v) => !v)}
                className="flex items-center gap-1 border border-sand bg-white px-3 py-1.5 text-xs transition hover:bg-sand"
              >
                <HelpCircle size={13} /> How to measure
              </button>
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => { e.preventDefault(); send(input); }}
              className="flex items-center gap-2 p-4 sm:p-6"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={500}
                placeholder={`e.g. ${example}`}
                className="input flex-1"
              />
              <button disabled={busy || !input.trim()} className="bg-charcoal p-3.5 text-white transition hover:bg-sand hover:text-charcoal disabled:opacity-40" aria-label="Send">
                <Send size={18} />
              </button>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}