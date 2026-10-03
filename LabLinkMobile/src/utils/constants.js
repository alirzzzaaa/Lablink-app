import { Platform } from "react-native";

/**
 * Release / no-cable: phone must reach this IP on the network.
 * Prefer laptop Mobile Hotspot (usually 192.168.137.1) if home Wi‑Fi blocks phone↔PC.
 * Same Wi‑Fi alternative: set to your laptop Wi‑Fi IPv4 from ipconfig (e.g. 192.168.1.33).
 * USB debug only: USE_USB_REVERSE=true → 127.0.0.1 via adb reverse.
 */
export const LAN_IP = "192.168.137.1";

/** false for release / no-cable use; true only with USB + adb reverse */
export const USE_USB_REVERSE = false;

export function getApiBaseUrl() {
  if (Platform.OS === "web") return "http://127.0.0.1:8000";
  if (USE_USB_REVERSE) return "http://127.0.0.1:8000";
  return `http://${LAN_IP}:8000`;
}

export const API_BASE_URL = getApiBaseUrl();

/** Allowed consumer email domains for new registrations */
export const ALLOWED_EMAIL_DOMAINS = [
  "gmail.com",
  "outlook.com",
  "yahoo.com",
  "icloud.com",
];

export function isAllowedEmailDomain(email) {
  const value = String(email || "").trim().toLowerCase();
  if (!value.includes("@")) return false;
  const domain = value.split("@").pop();
  return ALLOWED_EMAIL_DOMAINS.includes(domain);
}

export const ALLOWED_EMAIL_HINT =
  "Use Gmail, Outlook, Yahoo, or iCloud (e.g. you@gmail.com)";

export const PASSWORD_HINT =
  "At least 6 characters with uppercase, lowercase, a number, and a special character";

export function getPasswordErrors(password) {
  const value = String(password || "");
  const errors = [];
  if (value.length < 6) errors.push("at least 6 characters");
  if (!/[A-Z]/.test(value)) errors.push("an uppercase letter");
  if (!/[a-z]/.test(value)) errors.push("a lowercase letter");
  if (!/[0-9]/.test(value)) errors.push("a number");
  if (!/[^A-Za-z0-9]/.test(value)) errors.push("a special character");
  return errors;
}

export function isStrongPassword(password) {
  return getPasswordErrors(password).length === 0;
}

export const ROLES = {
  STUDENT: "STUDENT",
  LAB: "LAB",
  ADMIN: "ADMIN",
};

export const BOOKING_STATUS = {
  REQUESTED: "REQUESTED",
  CONFIRMED: "CONFIRMED",
  SAMPLE_RECEIVED: "SAMPLE_RECEIVED",
  TESTING: "TESTING",
  REPORT_READY: "REPORT_READY",
  OUT_FOR_DELIVERY: "OUT_FOR_DELIVERY",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
};

export const BOOKING_STEPS = [
  "REQUESTED",
  "CONFIRMED",
  "SAMPLE_RECEIVED",
  "TESTING",
  "REPORT_READY",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
];

export const URGENCY = {
  NORMAL: "NORMAL",
  PRIORITY: "PRIORITY",
  URGENT: "URGENT",
};

export const REQUEST_STATUS = {
  OPEN: "OPEN",
  IN_BIDDING: "IN_BIDDING",
  BOOKED: "BOOKED",
  CANCELLED: "CANCELLED",
};

export const BID_STATUS = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
  WITHDRAWN: "WITHDRAWN",
};

export const LAB_TYPES = ["University", "Private", "Research Center"];

export const COLORS = {
  primary: "#1E6F9F",
  primaryDark: "#155A82",
  primarySoft: "#E3F2F9",
  mint: "#2A9D8F",
  mintSoft: "#E6F7F5",
  success: "#2D8A5E",
  successSoft: "#EAF7F0",
  warning: "#D97706",
  warningSoft: "#FFF7ED",
  danger: "#DC4C4C",
  dangerSoft: "#FEF2F2",
  backgroundBase: "#EAF4F8",
  backgroundWash: "rgba(255, 255, 255, 0.4)",
  background: "#EAF4F8",
  card: "#FFFFFF",
  cardMuted: "rgba(255,255,255,0.92)",
  text: "#12324A",
  subtext: "#5B7385",
  border: "#D5E3EC",
  white: "#FFFFFF",
  overlay: "rgba(18, 50, 74, 0.4)",
  accent: "#0EA5A0",
};

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const SHADOW = {
  soft: {
    shadowColor: "#12324A",
    shadowOpacity: 0.07,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  medium: {
    shadowColor: "#12324A",
    shadowOpacity: 0.12,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
};

export const STATUS_COLORS = {
  REQUESTED: "#D97706",
  CONFIRMED: "#1E6F9F",
  SAMPLE_RECEIVED: "#3B82F6",
  TESTING: "#6366F1",
  REPORT_READY: "#2A9D8F",
  OUT_FOR_DELIVERY: "#CA8A04",
  COMPLETED: "#2D8A5E",
  CANCELLED: "#DC4C4C",
  PENDING: "#D97706",
  APPROVED: "#2D8A5E",
  REJECTED: "#DC4C4C",
  OPEN: "#1E6F9F",
  IN_BIDDING: "#2A9D8F",
  BOOKED: "#2D8A5E",
  ACCEPTED: "#2D8A5E",
  WITHDRAWN: "#5B7385",
};

export const statusLabel = (status) =>
  (status || "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** Human-readable place name — never show lat/lng degrees in the UI. */
export function labLocationLabel(lab) {
  if (!lab) return "Location not set";
  const address = String(lab.address || "").trim();
  const city = String(lab.city || "").trim();
  if (address && city) {
    const lowerAddr = address.toLowerCase();
    const lowerCity = city.toLowerCase();
    if (lowerAddr.includes(lowerCity)) return address;
    return `${address}, ${city}`;
  }
  if (address) return address;
  if (city) return city;
  return "Location not set";
}
