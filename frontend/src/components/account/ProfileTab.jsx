import { useState } from "react";
import toast from "react-hot-toast";
import { useAuthStore } from "../../store/authStore";
import { getErrorMessage } from "../../services/api";

export default function ProfileTab() {
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const [form, setForm] = useState({ full_name: user.full_name, phone: user.phone || "" });
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateProfile(form);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update profile"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="max-w-lg space-y-5">
      <h2 className="font-display text-2xl">Profile</h2>
      <div>
        <label className="label" htmlFor="full_name">Full name</label>
        <input id="full_name" value={form.full_name} required
          onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" value={user.email} disabled className="input cursor-not-allowed opacity-60" />
      </div>
      <div>
        <label className="label" htmlFor="phone">Phone</label>
        <input id="phone" type="tel" value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" />
      </div>
      <button disabled={busy} className="btn-primary disabled:opacity-60">
        {busy ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}