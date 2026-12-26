export default function ProductGridSkeleton({
  count = 10,
  className = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
}) {
  return (
    <div className={`grid gap-x-3 gap-y-8 sm:gap-x-4 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[2/3] bg-sand-light" />
          <div className="mt-4 h-3 w-1/3 bg-sand-light" />
          <div className="mt-3 h-4 w-2/3 bg-sand-light" />
          <div className="mt-3 h-3 w-1/4 bg-sand-light" />
        </div>
      ))}
    </div>
  );
}