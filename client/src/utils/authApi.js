import axios from "axios";

const api = axios.create();

// Attach JWT automatically
api.interceptors.request.use((config) => {
  let token = null;
  try {
    token = localStorage.getItem("token") || sessionStorage.getItem("token");
  } catch {
    // Requests can still proceed anonymously when browser storage is unavailable.
  }
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
