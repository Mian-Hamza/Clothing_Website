import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";
import AuthShell from "../components/ui/AuthShell";
import { useAuthStore } from "../store/authStore";
import { getErrorMessage } from "../services/api";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const { user, login } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";

  if (user) return <Navigate to={user.role === "admin" && from === "/" ? "/admin" : from} replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      toast.success(`Welcome back, ${u.full_name.split(" ")[0]}`);
      navigate(u.role === "admin" && from === "/" ? "/admin" : from, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Login failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell 
      eyebrow="Sign in"
      title="Welcome back"
      subtitle={
  <>
    Log in to your{" "}
    <img src="/funoon-logo-black.png" alt="Funoon" className="mx-0.5 inline-block h-5 w-auto align-middle opacity-60" />{" "}
    account.
  </>
}
      blurb="Pick up where you left off. Your cart, orders and saved measurements are waiting for you."
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email"
            value={form.email} onChange={onChange} className="input" placeholder="you@example.com" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <div className="relative">
            <input id="password" name="password" type={show ? "text" : "password"} required autoComplete="current-password"
              value={form.password} onChange={onChange} className="input pr-12" placeholder="••••••••" />
            <button type="button" onClick={() => setShow((v) => !v)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-charcoal/50" aria-label="Toggle password">
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <button disabled={busy} className="btn-primary w-full disabled:opacity-60">
          {busy ? "Logging in..." : "Log in"}
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-charcoal/60">
        New to{" "}
<img src="/funoon-logo-black.png" alt="Funoon" className="mx-0.5 inline-block h-4 w-auto align-middle opacity-60" />?{" "}
        <Link to="/register" state={location.state} className="text-charcoal underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}