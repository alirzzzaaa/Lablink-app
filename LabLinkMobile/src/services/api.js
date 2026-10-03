import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApiBaseUrl } from "../utils/constants";

const api = axios.create({
  timeout: 20000,
});

api.interceptors.request.use(async (config) => {
  // Always resolve at request time (phone vs web)
  config.baseURL = getApiBaseUrl();
  try {
    const stored = await AsyncStorage.getItem("auth");
    if (stored) {
      const { token } = JSON.parse(stored);
      if (token) config.headers.Authorization = `Bearer ${token}`;
    }
  } catch (_) {}
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const detail = error?.response?.data?.detail;
    let message = "Something went wrong";
    if (typeof detail === "string") message = detail;
    else if (Array.isArray(detail)) message = detail.map((d) => d.msg || d).join(", ");
    else if (error?.message === "Network Error") {
      const base = getApiBaseUrl();
      message = `Cannot reach server at ${base}. Same Wi‑Fi? Backend running with --host 0.0.0.0? Windows Firewall allow port 8000?`;
    } else if (error?.message) message = error.message;
    return Promise.reject(new Error(message));
  }
);

export default api;
