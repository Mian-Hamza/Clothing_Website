import { Link } from "react-router-dom";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-[calc(100vh-110px)] md:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden md:flex flex-col justify-between bg-charcoal p-12 text-white overflow-hidden">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sand/10" />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-sand/10" />
        <Link to="/" className="relative font-display text-3xl tracking-luxe uppercase">Funoon</Link>
        <div className="relative">
          <p className="font-display text-4xl leading-snug">
            Dress with <span className="text-sand">intention.</span>
          </p>
          <p className="mt-4 max-w-sm text-white/60 text-sm">
            Create an account to track orders, save your measurements and get perfect-fit
            recommendations from our AI size advisor.
          </p>
        </div>
        <p className="relative text-xs text-white/40">© {new Date().getFullYear()} Funoon</p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <h1 className="font-display text-4xl mb-2">{title}</h1>
          <p className="text-charcoal/60 mb-8 text-sm">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}