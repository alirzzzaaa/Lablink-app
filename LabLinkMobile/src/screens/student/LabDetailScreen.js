import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from "react-native";
import CustomButton from "../../components/CustomButton";
import InputField from "../../components/InputField";
import api from "../../services/api";
import { COLORS, URGENCY, labLocationLabel } from "../../utils/constants";

export default function LabDetailScreen({ route, navigation }) {
  const { labId, lab: initialLab } = route.params || {};
  const [lab, setLab] = useState(initialLab || null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(!initialLab);
  const [showBook, setShowBook] = useState(false);
  const [booking, setBooking] = useState({ technique: "", urgency: "NORMAL", notes: "" });
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        if (labId) {
          const { data } = await api.get(`/labs/${labId}`);
          setLab(data);
          const techs = (data.techniques || "").split(",").map((t) => t.trim()).filter(Boolean);
          setBooking((b) => ({ ...b, technique: techs[0] || "" }));
          try {
            const rev = await api.get(`/labs/${labId}/reviews`);
            setReviews(rev.data || []);
          } catch (_) {}
        }
      } catch (e) {
        Alert.alert("Error", e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [labId]);

  const submitBooking = async () => {
    if (!booking.technique.trim()) {
      Alert.alert("Required", "Please enter a technique.");
      return;
    }
    setBookingLoading(true);
    try {
      await api.post("/student/bookings", {
        lab_id: lab.id,
        technique: booking.technique.trim(),
        urgency: booking.urgency,
        notes: booking.notes || null,
      });
      Alert.alert("Booked", "Your booking request was submitted.", [
        { text: "View bookings", onPress: () => navigation.navigate("Bookings") },
        { text: "OK" },
      ]);
      setShowBook(false);
    } catch (e) {
      Alert.alert("Booking failed", e.message);
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading || !lab) {
    return (
      <View style={styles.center}>
        <Text style={styles.sub}>{loading ? "Loading…" : "Lab not found"}</Text>
      </View>
    );
  }

  const techs = (lab.techniques || "").split(",").map((t) => t.trim()).filter(Boolean);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.name}>{lab.name}</Text>
        <Text style={styles.city}>
          {labLocationLabel(lab)} · {lab.lab_type}
        </Text>
      </View>

      <View style={styles.card}>
        <Row label="Location" value={labLocationLabel(lab)} />
        <Row label="Reliability" value={`★ ${lab.reliability_score}`} />
        <Row label="Price / test" value={`Rs ${lab.price_per_test}`} />
        <Row label="Turnaround" value={`${lab.turnaround_days} days`} />
        <Row label="Calibration" value={lab.calibration_status} />
        <Row label="Techniques" value={lab.techniques} />
        {lab.description ? <Row label="About" value={lab.description} /> : null}
      </View>

      {!showBook ? (
        <CustomButton title="Book this lab" onPress={() => setShowBook(true)} />
      ) : (
        <View style={styles.card}>
          <Text style={styles.section}>New booking</Text>
          <View style={styles.chips}>
            {techs.map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.chip, booking.technique === t && styles.chipActive]}
                onPress={() => setBooking((b) => ({ ...b, technique: t }))}
              >
                <Text style={[styles.chipText, booking.technique === t && styles.chipTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {!techs.length ? (
            <InputField
              label="Technique"
              value={booking.technique}
              onChangeText={(v) => setBooking((b) => ({ ...b, technique: v }))}
            />
          ) : null}
          <View style={styles.chips}>
            {Object.values(URGENCY).map((u) => (
              <TouchableOpacity
                key={u}
                style={[styles.chip, booking.urgency === u && styles.chipActive]}
                onPress={() => setBooking((b) => ({ ...b, urgency: u }))}
              >
                <Text style={[styles.chipText, booking.urgency === u && styles.chipTextActive]}>{u}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <InputField
            label="Notes"
            value={booking.notes}
            onChangeText={(v) => setBooking((b) => ({ ...b, notes: v }))}
            placeholder="Optional"
          />
          <CustomButton title="Confirm Booking" onPress={submitBooking} loading={bookingLoading} />
          <CustomButton title="Cancel" variant="ghost" onPress={() => setShowBook(false)} />
        </View>
      )}

      <CustomButton title="Back" variant="secondary" onPress={() => navigation.goBack()} />

      <Text style={styles.section}>Reviews</Text>
      {reviews.length === 0 ? (
        <Text style={styles.sub}>No reviews yet.</Text>
      ) : (
        reviews.map((r) => (
          <View key={r.id} style={styles.review}>
            <Text style={styles.reviewTitle}>
              ★ {r.rating} · {r.student_name || "Student"}
            </Text>
            {r.comment ? <Text style={styles.sub}>{r.comment}</Text> : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
  },
  name: { fontSize: 22, fontWeight: "800", color: COLORS.white },
  city: { color: "rgba(255,255,255,0.85)", marginTop: 4 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { marginBottom: 12 },
  rowLabel: { fontSize: 12, color: COLORS.subtext, fontWeight: "600" },
  rowValue: { fontSize: 15, color: COLORS.text, fontWeight: "600", marginTop: 2 },
  section: { fontSize: 17, fontWeight: "800", color: COLORS.text, marginTop: 16, marginBottom: 8 },
  sub: { color: COLORS.subtext, fontSize: 13 },
  review: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reviewTitle: { fontWeight: "700", color: COLORS.text, marginBottom: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.subtext, fontWeight: "600" },
  chipTextActive: { color: COLORS.primary },
});
