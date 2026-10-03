import { Platform, Alert, Linking } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { API_BASE_URL } from "../utils/constants";

async function authToken() {
  try {
    const stored = await AsyncStorage.getItem("auth");
    if (!stored) return null;
    return JSON.parse(stored).token || null;
  } catch (_) {
    return null;
  }
}

export function resultPublicUrl(booking) {
  if (!booking?.result_file_url) return null;
  if (String(booking.result_file_url).startsWith("http")) return booking.result_file_url;
  return `${API_BASE_URL}${booking.result_file_url}`;
}

export function resultAuthUrl(bookingId) {
  return `${API_BASE_URL}/bookings/${bookingId}/result`;
}

/** Fetch result bytes with Bearer token. */
export async function fetchResultBlob(bookingId) {
  const token = await authToken();
  const res = await fetch(resultAuthUrl(bookingId), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    let message = "Could not download result";
    try {
      const err = await res.json();
      if (typeof err.detail === "string") message = err.detail;
    } catch (_) {}
    throw new Error(message);
  }
  const blob = await res.blob();
  const contentType = res.headers.get("content-type") || blob.type || "application/octet-stream";
  return { blob, contentType };
}

/** Open / preview the lab result (web + native). */
export async function viewBookingResult(booking) {
  if (!booking?.id || !booking.result_file_url) {
    throw new Error("No result file available yet");
  }

  if (Platform.OS === "web") {
    const { blob } = await fetchResultBlob(booking.id);
    const url = URL.createObjectURL(blob);
    if (typeof window !== "undefined") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
    return;
  }

  // Native: try authenticated download into cache, then open/share
  const token = await authToken();
  const filename = booking.result_file_name || `lab-result-${booking.id}.pdf`;
  const dest = `${FileSystem.cacheDirectory}${filename.replace(/[^\w.\-]+/g, "_")}`;

  const download = await FileSystem.downloadAsync(resultAuthUrl(booking.id), dest, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (download.status >= 400) {
    // Fallback to public static URL
    const publicUrl = resultPublicUrl(booking);
    const can = await Linking.canOpenURL(publicUrl);
    if (can) {
      await Linking.openURL(publicUrl);
      return;
    }
    throw new Error("Could not open result file");
  }

  const available = await Sharing.isAvailableAsync();
  if (available) {
    await Sharing.shareAsync(download.uri, {
      dialogTitle: "Open or save lab result",
      mimeType: guessMime(filename),
    });
  } else {
    await Linking.openURL(download.uri);
  }
}

/** Force a download (especially useful on web). */
export async function downloadBookingResult(booking) {
  if (!booking?.id || !booking.result_file_url) {
    throw new Error("No result file available yet");
  }
  const filename = booking.result_file_name || `lab-result-${booking.id}.pdf`;

  if (Platform.OS === "web") {
    const { blob } = await fetchResultBlob(booking.id);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }

  await viewBookingResult(booking);
}

function guessMime(filename = "") {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  return "application/octet-stream";
}

export function alertResultError(e) {
  Alert.alert("Result", e?.message || "Unable to open result file");
}
