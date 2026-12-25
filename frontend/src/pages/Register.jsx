import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Eye, EyeOff } from "lucide-react";
import AuthShell from "../components/ui/AuthShell";
import { useAuthStore } from "../store/authStore";
import { getErrorMessage } from "../services/api";
import GoogleSignIn, { googleEnabled } from "../components/ui/GoogleSignIn";

export default function Register() {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
  });

  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  const { user, register, loginWithGoogle } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";

  if (user) return <Navigate to={from} replace />;

  const onChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();

    if (
      form.password.length < 8 ||
      !/[A-Za-z]/.test(form.password) ||
      !/\d/.test(form.password)
    ) {
      return toast.error(
        "Password needs 8+ characters with a letter and a number"
      );
    }

    setBusy(true);

    try {
      const u = await register(form);
      toast.success(`Welcome to Funoon, ${u.full_name.split(" ")[0]}`);
      navigate(from, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Registration failed"));
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = async (credential) => {
    try {
      const { user: u, notice } = await loginWithGoogle(credential);

      toast.success(`Welcome to Funoon, ${u.full_name.split(" ")[0]}`);

      if (notice) toast(notice, { duration: 9000 });

      navigate(from, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Google sign-in failed"), {
        duration: 5000,
      });
    }
  };

  return (
    <AuthShell
      eyebrow="Join Funoon"
      title="Create account"
      subtitle="Join Funoon for faster checkout and personalised sizing."
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="full_name">
            Full name
          </label>
          <input
            id="full_name"
            name="full_name"
            required
            autoComplete="name"
            value={form.full_name}
            onChange={onChange}
            className="input"
            placeholder="Your name"
          />
        </div>

        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={onChange}
            className="input"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label className="label" htmlFor="phone">
            Phone (optional)
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={onChange}
            className="input"
            placeholder="03XX XXXXXXX"
          />
        </div>

        <div>
          <label className="label" htmlFor="password">
            Password
          </label>

          <div className="relative">
            <input
              id="password"
              name="password"
              type={show ? "text" : "password"}
              required
              autoComplete="new-password"
              value={form.password}
              onChange={onChange}
              className="input pr-12"
              placeholder="8+ characters, letter and number"
            />

            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-charcoal/50"
              aria-label="Toggle password"
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <button
          disabled={busy}
          className="btn-primary w-full disabled:opacity-60"
        >
          {busy ? "Creating account..." : "Create account"}
        </button>
      </form>

      {googleEnabled && (
        <div className="mt-5">
          <GoogleSignIn
            text="signup_with"
            onCredential={onGoogle}
          />
        </div>
      )}

      <p className="mt-8 text-center text-sm text-charcoal/60">
        Already have an account?{" "}
        <Link
          to="/login"
          state={location.state}
          className="text-charcoal underline underline-offset-4"
        >
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
