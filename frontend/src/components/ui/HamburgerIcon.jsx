const bar = "absolute left-0 h-[1.5px] w-full rounded-full bg-current transition-all duration-300 ease-out";

export default function HamburgerIcon({ open }) {
  return (
    <span className="relative block h-[14px] w-[22px]" aria-hidden="true">
      <span className={`${bar} ${open ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0 translate-y-0"}`} />
      <span className={`${bar} top-1/2 -translate-y-1/2 ${open ? "scale-x-0 opacity-0" : "scale-x-100 opacity-100"}`} />
      <span className={`${bar} ${open ? "top-1/2 -translate-y-1/2 -rotate-45" : "top-full -translate-y-full"}`} />
    </span>
  );
}