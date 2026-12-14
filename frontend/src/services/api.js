import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

// Attach JWT automatically (used from Step 3 onward)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("funoon_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;