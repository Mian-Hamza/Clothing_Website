export default function Loader({ fullScreen = false }) {
  return (
    <div className={`flex items-center justify-center ${fullScreen ? "min-h-screen bg-beige" : "py-20"}`}>
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-sand-light border-t-charcoal" />
    </div>
  );
}