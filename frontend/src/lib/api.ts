import axios from "axios";

const env = (import.meta as ImportMeta & { env: Record<string, string | undefined> }).env;

export const api = axios.create({
  baseURL: env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" }
});
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("carequeue_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
