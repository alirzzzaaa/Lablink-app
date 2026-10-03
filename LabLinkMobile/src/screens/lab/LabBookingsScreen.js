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
import { BOOKING_STEPS, COLORS, statusLabel } from "../../utils/constants";
import api from "../../services/api";

export default function LabBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/lab/bookings");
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

  const nextStatus = (booking) => {
    const idx = BOOKING_STEPS.indexOf(booking.status);
    if (idx < 0 || idx >= BOOKING_STEPS.length - 1) return null;
    let next = BOOKING_STEPS[idx + 1];
    if (next === "OUT_FOR_DELIVERY" && !booking.delivery_requested) {
      next = "COMPLETED";
    }
    return next;
  };

  const advance = async (booking) => {
    const next = nextStatus(booking);
    if (!next) {
      Alert.alert("Done", "No further status updates.");
      return;
    }
    try {
      await api.put(`/lab/bookings/${booking.id}/status`, { status: next });
      setBookings((list) =>
        list.map((b) => (b.id === booking.id ? { ...b, status: next } : b))
      );
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      data={bookings}
      keyExtractor={(item) => String(item.id)}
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
      ListHeaderComponent={
        <TouchableOpacity
          style={styles.mapLink}
          onPress={() => navigation.navigate("TrackMap", { mode: "labs" })}
        >
          <Text style={styles.mapLinkText}>View labs on map</Text>
        </TouchableOpacity>
      }
      ListEmptyComponent={<Text style={styles.empty}>No bookings for your lab yet.</Text>}
      renderItem={({ item }) => {
        const next = nextStatus(item);
        return (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => navigation.navigate("LabBookingManage", { booking: item })}
          >
            <View style={styles.row}>
              <Text style={styles.title}>{item.student_name || "Student"}</Text>
              <StatusChip status={item.status} />
            </View>
            <Text style={styles.sub}>
              {item.technique} · {item.urgency}
            </Text>
            <Text style={styles.email}>{item.student_email}</Text>
            {item.delivery_requested ? (
              <Text style={styles.delivery}>
                Delivery requested · Rs {item.delivery_fee} · {item.delivery_city}
              </Text>
            ) : null}
            {item.result_file_name ? (
              <Text style={styles.result}>Result uploaded: {item.result_file_name}</Text>
            ) : null}
            <Text style={styles.tapHint}>Tap to manage · upload result · delivery</Text>
            {next ? (
              <TouchableOpacity
                style={styles.btn}
                onPress={(e) => {
                  e?.stopPropagation?.();
                  advance(item);
                }}
              >
                <Text style={styles.btnText}>Mark as {statusLabel(next)}</Text>
              </TouchableOpacity>
            ) : null}
          </TouchableOpacity>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  empty: { textAlign: "center", color: COLORS.subtext, marginTop: 40 },
  mapLink: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: "center",
  },
  mapLinkText: { color: COLORS.primary, fontWeight: "800" },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontWeight: "800", color: COLORS.text, flex: 1, marginRight: 8 },
  sub: { color: COLORS.subtext, marginTop: 6 },
  email: { color: COLORS.primary, fontSize: 12, marginTop: 4 },
  delivery: { color: COLORS.warning, fontSize: 12, marginTop: 6, fontWeight: "700" },
  result: { color: COLORS.mint, fontSize: 12, marginTop: 4, fontWeight: "600" },
  tapHint: { color: COLORS.subtext, fontSize: 11, marginTop: 8 },
  btn: {
    marginTop: 12,
    backgroundColor: COLORS.mint,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  btnText: { color: COLORS.white, fontWeight: "700", fontSize: 13 },
});
