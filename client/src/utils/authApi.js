import axios from "axios";
import { attachHttpInterceptors } from "./http";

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

attachHttpInterceptors(api);

export default api;
