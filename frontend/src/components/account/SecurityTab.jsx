import { useState } from "react";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../services/api";

export default function SecurityTab() {
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm: "" });
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.new_password !== form.confirm) return toast.error("New passwords do not match");
    setBusy(true);
    try {
      await api.put("/auth/change-password", {
        current_password: form.current_password,
        new_password: form.new_password,
      });
      toast.success("Password updated");
      setForm({ current_password: "", new_password: "", confirm: "" });
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not change password"));
    } finally {
      setBusy(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <form onSubmit={onSubmit} className="max-w-lg space-y-5">
      <h2 className="font-display text-2xl">Change password</h2>
      <div>
        <label className="label" htmlFor="cur">Current password</label>
        <input id="cur" type="password" required autoComplete="current-password"
          value={form.current_password} onChange={set("current_password")} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="new">New password</label>
        <input id="new" type="password" required autoComplete="new-password" placeholder="8+ characters, letter and number"
          value={form.new_password} onChange={set("new_password")} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="conf">Confirm new password</label>
        <input id="conf" type="password" required autoComplete="new-password"
          value={form.confirm} onChange={set("confirm")} className="input" />
      </div>
      <button disabled={busy} className="btn-primary disabled:opacity-60">
        {busy ? "Updating..." : "Update password"}
      </button>
    </form>
  );
}