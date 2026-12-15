import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;

  const numbers = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) numbers.push(i);
    else if (numbers[numbers.length - 1] !== "...") numbers.push("...");
  }

  const btn = "flex h-10 min-w-10 items-center justify-center border px-3 text-sm transition";

  return (
    <nav className="mt-14 flex items-center justify-center gap-2" aria-label="Pagination">
      <button
        className={`${btn} border-sand-light bg-white disabled:opacity-30`}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft size={16} />
      </button>

      {numbers.map((n, i) =>
        n === "..." ? (
          <span key={`d${i}`} className="px-1 text-charcoal/40">…</span>
        ) : (
          <button
            key={n}
            onClick={() => onChange(n)}
            className={`${btn} ${n === page ? "border-charcoal bg-charcoal text-white" : "border-sand-light bg-white hover:border-charcoal"}`}
          >
            {n}
          </button>
        )
      )}

      <button
        className={`${btn} border-sand-light bg-white disabled:opacity-30`}
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight size={16} />
      </button>
    </nav>
  );
}