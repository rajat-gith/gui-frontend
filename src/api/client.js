import axios from "axios";

export const API_BASE_URL = (process.env.REACT_APP_API_BASE_URL || "").replace(/\/+$/, "");

/** ws(s)://host/ws, derived from the API base URL unless explicitly configured. */
export const getWebSocketUrl = () => {
  const explicit = process.env.REACT_APP_WS_URL;
  if (explicit && /^wss?:\/\//.test(explicit)) return explicit;
  const base = API_BASE_URL || window.location.origin;
  return `${base.replace(/^http/, "ws")}/ws`;
};

const client = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  timeout: 60000,
  headers: { "Content-Type": "application/json" },
});

let getToken = () => null;
let onUnauthorized = () => {};

/** Wired up by the store so the client can read the token and react to 401s. */
export const configureClient = ({ tokenGetter, unauthorizedHandler }) => {
  getToken = tokenGetter;
  onUnauthorized = unauthorizedHandler;
};

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = /\/auth\/(login|register)$/.test(error.config?.url || "");
    if (error.response?.status === 401 && !isAuthCall) onUnauthorized();
    return Promise.reject(error);
  }
);

/** A human-readable message for any axios / network error. */
export const getErrorMessage = (error, fallback = "Something went wrong") => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === "ECONNABORTED") return "The request timed out";
  if (error?.request && !error.response) {
    return "Cannot reach the server. Check that the backend is running.";
  }
  return error?.message || fallback;
};

export default client;
