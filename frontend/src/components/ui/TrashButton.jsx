import { playTrash } from "../../utils/sounds";

const TONES = {
  light: "text-charcoal/40 hover:bg-red-50 hover:text-red-600 focus-visible:bg-red-50 focus-visible:text-red-600",
  dark: "text-white/80 hover:bg-red-500/25 hover:text-red-300 focus-visible:bg-red-500/25 focus-visible:text-red-300",
};

// Use inside any element that has the class "trash-btn": its lid lifts when that element is hovered
export function TrashIcon({ size = 18 }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <g className="trash-lid">
        <path d="M3 6h18" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      </g>
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <line x1="10" x2="10" y1="11" y2="17" />
      <line x1="14" x2="14" y1="11" y2="17" />
    </svg>
  );
}

export default function TrashButton({
  onClick, label = "Remove item", size = 18, tone = "light", box = "h-9 w-9", sound = true, className = "",
}) {
  const handle = (e) => {
    if (sound) playTrash();
    onClick?.(e);
  };
  return (
    <button
      type="button"
      onClick={handle}
      aria-label={label}
      title={label}
      className={`trash-btn flex items-center justify-center rounded-full transition-colors duration-200 focus-visible:outline-none ${box} ${TONES[tone] || TONES.light} ${className}`}
    >
      <TrashIcon size={size} />
    </button>
  );
}