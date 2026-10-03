import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { useFocusEffect } from "@react-navigation/native";
import StatusTimeline from "../../components/StatusTimeline";
import CustomButton from "../../components/CustomButton";
import api from "../../services/api";
import {
  alertResultError,
  viewBookingResult,
} from "../../services/resultFiles";
import { BOOKING_STEPS, COLORS, statusLabel, API_BASE_URL } from "../../utils/constants";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function LabBookingManageScreen({ route, navigation }) {
  const [booking, setBooking] = useState(route.params?.booking);
  const [pendingFile, setPendingFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    if (!booking?.id) return;
    try {
      const { data } = await api.get(`/bookings/${booking.id}`);
      setBooking(data);
    } catch (_) {}
  };

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [booking?.id])
  );

  if (!booking) {
    return (
      <View style={styles.center}>
        <Text>Booking not found</Text>
      </View>
    );
  }

  const nextStatus = () => {
    const idx = BOOKING_STEPS.indexOf(booking.status);
    if (idx < 0 || idx >= BOOKING_STEPS.length - 1) return null;
    let next = BOOKING_STEPS[idx + 1];
    if (next === "OUT_FOR_DELIVERY" && !booking.delivery_requested) {
      next = "COMPLETED";
    }
    return next;
  };

  const advance = async () => {
    const next = nextStatus();
    if (!next) {
      Alert.alert("Done", "No further status updates.");
      return;
    }
    setLoading(true);
    try {
      await api.put(`/lab/bookings/${booking.id}/status`, { status: next });
      await refresh();
      Alert.alert("Updated", `Status is now ${statusLabel(next)}`);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  /** Step 1: choose a file (not uploaded yet). */
  const chooseFile = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
        type: ["application/pdf", "image/*"],
      });
      if (picked.canceled || !picked.assets?.length) return;
      const asset = picked.assets[0];
      setPendingFile({
        uri: asset.uri,
        name: asset.name || "report.pdf",
        mimeType: asset.mimeType || "application/pdf",
        size: asset.size,
      });
    } catch (e) {
      Alert.alert("Error", e.message || "Could not pick file");
    }
  };

  /** Step 2: Save — upload to server so the student can view/download. */
  const saveResult = async () => {
    if (!pendingFile) {
      Alert.alert("No file selected", "Tap “Choose file” first, then Save result.");
      return;
    }
    setLoading(true);
    try {
      const form = new FormData();
      if (Platform.OS === "web") {
        const blobRes = await fetch(pendingFile.uri);
        const blob = await blobRes.blob();
        form.append("file", blob, pendingFile.name);
      } else {
        form.append("file", {
          uri: pendingFile.uri,
          name: pendingFile.name,
          type: pendingFile.mimeType,
        });
      }

      const stored = await AsyncStorage.getItem("auth");
      const token = stored ? JSON.parse(stored).token : null;

      const res = await fetch(`${API_BASE_URL}/lab/bookings/${booking.id}/result`, {
        method: "POST",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: form,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const detail = err.detail;
        throw new Error(
          typeof detail === "string"
            ? detail
            : Array.isArray(detail)
            ? detail.map((d) => d.msg || d).join(", ")
            : "Save failed"
        );
      }
      const data = await res.json();
      setBooking(data);
      setPendingFile(null);
      Alert.alert(
        "Result saved",
        `"${data.result_file_name || pendingFile.name}" is saved. The student can now view and download it from Track Order / My Results.`
      );
    } catch (e) {
      Alert.alert("Error", e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  const previewSaved = async () => {
    setLoading(true);
    try {
      await viewBookingResult(booking);
    } catch (e) {
      alertResultError(e);
    } finally {
      setLoading(false);
    }
  };

  const startDelivery = async () => {
    setLoading(true);
    try {
      const { data } = await api.post(`/lab/bookings/${booking.id}/start-delivery`);
      setBooking(data);
      Alert.alert("Out for delivery", "Student can track the rider on the map.");
      navigation.navigate("TrackMap", { mode: "delivery", bookingId: booking.id });
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  const nudgeRider = async () => {
    const labLat = booking.lab_lat ?? 33.6844;
    const labLng = booking.lab_lng ?? 73.0479;
    const destLat = booking.student_lat ?? labLat;
    const destLng = booking.student_lng ?? labLng;
    const curLat = booking.rider_lat ?? labLat;
    const curLng = booking.rider_lng ?? labLng;
    const nextLat = curLat + (destLat - curLat) * 0.25;
    const nextLng = curLng + (destLng - curLng) * 0.25;
    setLoading(true);
    try {
      const { data } = await api.put(`/lab/bookings/${booking.id}/rider`, {
        rider_lat: nextLat,
        rider_lng: nextLng,
      });
      setBooking(data);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  const next = nextStatus();
  const hasSavedResult = !!booking.result_file_url;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Text style={styles.title}>{booking.student_name || "Student"}</Text>
      <Text style={styles.sub}>
        {booking.technique} · {booking.urgency}
      </Text>
      <Text style={styles.email}>{booking.student_email}</Text>

      <View style={styles.card}>
        <Text style={styles.section}>Status timeline</Text>
        <StatusTimeline status={booking.status} />
      </View>

      {next ? (
        <CustomButton
          title={`Mark as ${statusLabel(next)}`}
          onPress={advance}
          loading={loading}
          variant="mint"
        />
      ) : null}

      <View style={styles.card}>
        <Text style={styles.section}>Test result file</Text>
        <Text style={styles.hint}>
          1) Choose a PDF or image · 2) Tap Save result so the student can view and download it.
        </Text>

        {hasSavedResult ? (
          <View style={styles.savedBox}>
            <Text style={styles.savedLabel}>Saved for student</Text>
            <Text style={styles.file}>{booking.result_file_name || "Lab report"}</Text>
            <CustomButton
              title="Preview saved file"
              outline
              onPress={previewSaved}
              loading={loading}
            />
          </View>
        ) : (
          <Text style={styles.waiting}>No result saved yet.</Text>
        )}

        {pendingFile ? (
          <View style={styles.pendingBox}>
            <Text style={styles.pendingLabel}>Selected (not saved yet)</Text>
            <Text style={styles.pendingName}>{pendingFile.name}</Text>
            {pendingFile.size ? (
              <Text style={styles.pendingSize}>
                {(pendingFile.size / 1024).toFixed(1)} KB
              </Text>
            ) : null}
          </View>
        ) : null}

        <CustomButton
          title={pendingFile ? "Change file" : "Choose file"}
          variant="secondary"
          onPress={chooseFile}
          disabled={loading}
        />
        <CustomButton
          title={hasSavedResult ? "Save / replace result" : "Save result"}
          onPress={saveResult}
          loading={loading}
          disabled={!pendingFile}
          variant="mint"
        />
        {pendingFile ? (
          <CustomButton
            title="Clear selection"
            variant="ghost"
            onPress={() => setPendingFile(null)}
            disabled={loading}
          />
        ) : null}
      </View>

      {booking.delivery_requested ? (
        <View style={styles.card}>
          <Text style={styles.section}>Physical delivery</Text>
          <Text style={styles.hint}>
            {booking.delivery_address}, {booking.delivery_city}
          </Text>
          <Text style={styles.fee}>Fee: Rs {booking.delivery_fee}</Text>
          {booking.status !== "OUT_FOR_DELIVERY" && booking.status !== "COMPLETED" ? (
            <CustomButton title="Start rider delivery" onPress={startDelivery} loading={loading} />
          ) : null}
          {booking.status === "OUT_FOR_DELIVERY" ? (
            <>
              <CustomButton title="Update rider position (demo)" onPress={nudgeRider} loading={loading} />
              <CustomButton
                title="Open live map"
                outline
                onPress={() =>
                  navigation.navigate("TrackMap", {
                    mode: "delivery",
                    bookingId: booking.id,
                  })
                }
              />
            </>
          ) : null}
        </View>
      ) : (
        <Text style={styles.hint}>Student has not requested hard-copy delivery yet.</Text>
      )}

      <CustomButton title="Back" variant="ghost" onPress={() => navigation.goBack()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "800", color: COLORS.text },
  sub: { color: COLORS.subtext, marginTop: 4 },
  email: { color: COLORS.primary, marginTop: 4, marginBottom: 12 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  section: { fontSize: 16, fontWeight: "800", color: COLORS.text, marginBottom: 8 },
  hint: { color: COLORS.subtext, fontSize: 13, marginBottom: 10, lineHeight: 18 },
  waiting: { color: COLORS.subtext, marginBottom: 10, fontStyle: "italic" },
  savedBox: {
    backgroundColor: COLORS.mintSoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  savedLabel: { fontSize: 11, fontWeight: "800", color: COLORS.mint, marginBottom: 4 },
  file: { color: COLORS.text, fontWeight: "700", marginBottom: 8 },
  pendingBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  pendingLabel: { fontSize: 11, fontWeight: "800", color: COLORS.primary, marginBottom: 4 },
  pendingName: { color: COLORS.text, fontWeight: "700" },
  pendingSize: { color: COLORS.subtext, fontSize: 12, marginTop: 2 },
  fee: { color: COLORS.primary, fontWeight: "800", marginBottom: 10 },
});
