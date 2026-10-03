import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { StatusChip } from "../../components/StatusTimeline";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

const STATUS_OPTIONS = [
  "CONFIRMED",
  "SAMPLE_RECEIVED",
  "TESTING",
  "REPORT_READY",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "CANCELLED",
];

export default function ManageBookingsScreen() {
  const [bookings, setBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("ALL");

  const load = async () => {
    try {
      const { data } = await api.get("/admin/bookings");
      setBookings(data || []);
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const updateStatus = (booking) => {
    Alert.alert(
      "Update status",
      `${booking.technique} · ${booking.student_name || "Student"}`,
      [
        ...STATUS_OPTIONS.map((s) => ({
          text: s.replace(/_/g, " "),
          onPress: async () => {
            try {
              await api.put(`/admin/bookings/${booking.id}/status`, { status: s });
              await load();
            } catch (e) {
              Alert.alert("Error", e.message);
            }
          },
        })),
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  const filtered =
    filter === "ALL" ? bookings : bookings.filter((b) => b.status === filter);

  const filters = ["ALL", "CONFIRMED", "TESTING", "COMPLETED", "CANCELLED"];

  return (
    <View style={styles.screen}>
      <FlatList
        horizontal
        data={filters}
        keyExtractor={(i) => i}
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 52, marginTop: 8 }}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.chip, filter === item && styles.chipActive]}
            onPress={() => setFilter(item)}
          >
            <Text style={[styles.chipText, filter === item && styles.chipTextActive]}>
              {item === "ALL" ? "All" : item.replace(/_/g, " ")}
            </Text>
          </TouchableOpacity>
        )}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
            tintColor={COLORS.primary}
          />
        }
        ListEmptyComponent={<Text style={styles.empty}>No bookings.</Text>}
        ListHeaderComponent={
          <Text style={styles.count}>{filtered.length} bookings · tap to change status</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => updateStatus(item)}>
            <View style={styles.row}>
              <Text style={styles.title}>{item.lab_name || "Lab"}</Text>
              <StatusChip status={item.status} />
            </View>
            <Text style={styles.sub}>
              {item.student_name} · {item.technique}
            </Text>
            <Text style={styles.email}>{item.student_email}</Text>
            <Text style={styles.cta}>Tap to update status →</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 36,
    justifyContent: "center",
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.subtext, fontWeight: "600" },
  chipTextActive: { color: COLORS.white },
  count: { fontWeight: "800", color: COLORS.text, marginBottom: 10 },
  empty: { textAlign: "center", color: COLORS.subtext, marginTop: 40 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontWeight: "700", color: COLORS.text, flex: 1, marginRight: 8 },
  sub: { color: COLORS.subtext, marginTop: 6, fontSize: 13 },
  email: { color: COLORS.primary, fontSize: 12, marginTop: 2 },
  cta: { color: COLORS.mint, fontWeight: "700", marginTop: 8, fontSize: 12 },
});
