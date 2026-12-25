import { create } from "zustand";
import api, { TOKEN_KEY } from "../services/api";

export const useAuthStore = create((set) => ({
  user: null,
  loading: true, // true until the first session check finishes

  // Called once when the app starts
  init: async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      set({ loading: false });
      return;
    }
    try {
      const { data } = await api.get("/auth/me");
      set({ user: data.user, loading: false });
    } catch {
      localStorage.removeItem(TOKEN_KEY);
      set({ user: null, loading: false });
    }
  },

  login: async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem(TOKEN_KEY, data.token);
    set({ user: data.user });
    return data.user;
  },

  register: async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    localStorage.setItem(TOKEN_KEY, data.token);
    set({ user: data.user });
    return data.user;
  },
    loginWithGoogle: async (credential) => {
    const { data } = await api.post("/auth/google", { credential });
    localStorage.setItem(TOKEN_KEY, data.token);
    set({ user: data.user });
    return { user: data.user, notice: data.notice || null };
  },

  updateProfile: async (payload) => {
    const { data } = await api.put("/auth/me", payload);
    set({ user: data.user });
    return data.user;
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    set({ user: null });
  },
}));

// If the API says the token is dead, clear the user
window.addEventListener("funoon:logout", () => useAuthStore.setState({ user: null }));