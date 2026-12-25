import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { BadgeCheck, Star } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDate } from "../../utils/format";
import { playTrash } from "../../utils/sounds";
import Stars from "../ui/Stars";
import { ConfirmDialog, Skeleton } from "../admin/AdminUI";

const LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div>
      <div className="flex gap-1" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onMouseEnter={() => setHover(n)} onFocus={() => setHover(n)} onBlur={() => setHover(0)}
            onClick={() => onChange(n)}
            className="rounded-full p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
          >
            <Star
              size={30} strokeWidth={1.5}
              className={n <= shown ? "text-amber-500" : "text-sand"}
              fill={n <= shown ? "currentColor" : "none"}
            />
          </button>
        ))}
      </div>
      <p className="mt-1 h-5 text-xs text-charcoal/60">{LABELS[shown] || "Tap a star to rate"}</p>
    </div>
  );
}

function ReviewItem({ r }) {
  return (
    <li className="py-6">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-charcoal font-display text-lg text-sand">
          {r.author[0]?.toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="font-medium">{r.author}</p>
            {r.mine && <span className="rounded-full bg-sand/30 px-2 py-0.5 text-[10px] uppercase tracking-widest text-sand-dark">You</span>}
            <span className="inline-flex items-center gap-1 text-xs text-green-700">
              <BadgeCheck size={14} /> Verified purchase
            </span>
            <span className="text-xs text-charcoal/40">{formatDate(r.created_at)}</span>
          </div>
          <Stars value={r.rating} size={15} className="mt-1.5" />
          {r.title && <p className="mt-3 font-display text-lg leading-snug">{r.title}</p>}
          {r.body && <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-charcoal/75">{r.body}</p>}
        </div>
      </div>
    </li>
  );
}

export default function ProductReviews({ product, data, reload }) {
  const location = useLocation();
  const sectionRef = useRef(null);

  const [more, setMore] = useState([]);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const mine = data?.my_review;

  // fresh data: reset extra pages and fill the form with the customer's own review
  useEffect(() => {
    setMore([]);
    setPage(1);
    setRating(mine?.rating || 0);
    setTitle(mine?.title || "");
    setText(mine?.body || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // links like /product/x?review=1#reviews scroll here and open the form
  useEffect(() => {
    if (!data) return;
    if (location.hash === "#reviews") sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (new URLSearchParams(location.search).get("review") === "1" && data.can_review) setFormOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.logged_in]);

  const all = data ? [...data.reviews, ...more] : [];
  const hasMore = data && page < data.pagination.pages;

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const { data: d } = await api.get(`/products/${product.slug}/reviews`, { params: { page: page + 1, limit: 6 } });
      setMore((m) => [...m, ...d.reviews]);
      setPage(page + 1);
    } catch {
      toast.error("Could not load more reviews");
    } finally {
      setLoadingMore(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return toast.error("Please choose a star rating");
    setBusy(true);
    try {
      await api.post(`/products/${product.slug}/reviews`, { rating, title, body: text });
      toast.success(mine ? "Review updated" : "Thank you for your review!");
      setFormOpen(false);
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save your review"), { duration: 5000 });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/products/${product.slug}/reviews/mine`);
      playTrash();
      toast.success("Review deleted");
      setConfirmDelete(false);
      setFormOpen(false);
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete your review"));
    } finally {
      setBusy(false);
    }
  };

  const summary = data?.summary;

  return (
    <section id="reviews" ref={sectionRef} className="mt-24 scroll-mt-32 border-t border-sand-light pt-16">
      <div className="mb-10 text-center">
        <p className="mb-2 text-xs uppercase tracking-luxe text-sand-dark">Customer reviews</p>
        <h2 className="section-title">What our customers say</h2>
      </div>

      {!data ? (
        <Skeleton className="mx-auto h-40 w-full max-w-3xl" />
      ) : (
        <div className="mx-auto max-w-4xl">
          {/* Summary */}
          <div className="grid items-center gap-8 rounded-2xl bg-white p-6 shadow-soft sm:grid-cols-[200px_1fr] sm:p-8">
            <div className="text-center">
              <p className="font-display text-6xl">{summary.count ? summary.average.toFixed(1) : "–"}</p>
              <Stars value={summary.average} size={20} className="mt-2" />
              <p className="mt-2 text-xs text-charcoal/50">
                {summary.count} review{summary.count === 1 ? "" : "s"}
              </p>
            </div>
            <ul className="space-y-2">
              {[5, 4, 3, 2, 1].map((n) => {
                const c = summary.distribution[n] || 0;
                const pct = summary.count ? (c / summary.count) * 100 : 0;
                return (
                  <li key={n} className="flex items-center gap-3 text-xs">
                    <span className="w-8 text-charcoal/60">{n} ★</span>
                    <span className="h-2 flex-1 overflow-hidden bg-beige">
                      <span className="block h-full bg-amber-500 transition-all duration-700" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="w-6 text-right text-charcoal/50">{c}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Write a review */}
          <div className="mt-6 bg-beige p-5 text-center text-sm">
            {!data.logged_in ? (
              <p className="text-charcoal/70">
                <Link to="/login" state={{ from: location.pathname }} className="underline underline-offset-4">Log in</Link>{" "}
                to review products you've received.
              </p>
            ) : data.can_review ? (
              !formOpen && (
                <button type="button" onClick={() => setFormOpen(true)} className="btn-primary">
                  {mine ? "Edit your review" : "Write a review"}
                </button>
              )
            ) : (
              <p className="text-charcoal/70">Only customers who have received this product can review it.</p>
            )}

            {formOpen && data.can_review && (
              <motion.form
                initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                onSubmit={submit} className="mx-auto max-w-xl space-y-5 text-left"
              >
                <div className="flex justify-center"><StarInput value={rating} onChange={setRating} /></div>
                <div>
                  <label className="label" htmlFor="rv-title">Title (optional)</label>
                  <input id="rv-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="input" placeholder="Sum it up in a few words" />
                </div>
                <div>
                  <label className="label" htmlFor="rv-body">Your review (optional)</label>
                  <textarea id="rv-body" rows={4} value={text} onChange={(e) => setText(e.target.value)} maxLength={1500} className="input" placeholder="How are the fit, fabric and quality?" />
                  <p className="mt-1 text-right text-xs text-charcoal/40">{text.length}/1500</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-3">
                    <button disabled={busy} className="btn-primary !py-3 disabled:opacity-60">
                      {busy ? "Saving..." : mine ? "Update review" : "Post review"}
                    </button>
                    <button type="button" onClick={() => setFormOpen(false)} className="btn-outline !py-3">Cancel</button>
                  </div>
                  {mine && (
                    <button type="button" onClick={() => setConfirmDelete(true)} className="text-xs uppercase tracking-widest text-red-600 underline underline-offset-4">
                      Delete my review
                    </button>
                  )}
                </div>
              </motion.form>
            )}
          </div>

          {/* List */}
          {all.length === 0 ? (
            <p className="py-14 text-center text-charcoal/60">No reviews yet. Be the first to share your thoughts once you've received this piece.</p>
          ) : (
            <ul className="mt-4 divide-y divide-sand-light">
              {all.map((r) => <ReviewItem key={r.id} r={r} />)}
            </ul>
          )}

          {hasMore && (
            <div className="mt-6 text-center">
              <button onClick={loadMore} disabled={loadingMore} className="btn-outline disabled:opacity-60">
                {loadingMore ? "Loading..." : "Show more reviews"}
              </button>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete} danger busy={busy}
        title="Delete your review?" message="Your review will be removed from this product."
        confirmText="Delete" onConfirm={remove} onCancel={() => setConfirmDelete(false)}
      />
    </section>
  );
}