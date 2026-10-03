import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { StatusChip } from "../../components/StatusTimeline";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

export default function MyBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("ALL");

  const load = async () => {
    try {
      const { data } = await api.get("/student/bookings");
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

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const filtered =
    filter === "ALL" ? bookings : bookings.filter((b) => b.status === filter);

  const filters = [
    "ALL",
    "CONFIRMED",
    "TESTING",
    "REPORT_READY",
    "OUT_FOR_DELIVERY",
    "COMPLETED",
    "CANCELLED",
  ];

  return (
    <View style={styles.screen}>
      <FlatList
        horizontal
        data={filters}
        keyExtractor={(i) => i}
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.filterChip, filter === item && styles.filterActive]}
            onPress={() => setFilter(item)}
          >
            <Text style={[styles.filterText, filter === item && styles.filterTextActive]}>
              {item === "ALL" ? "All" : item.replace(/_/g, " ")}
            </Text>
          </TouchableOpacity>
        )}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
        ListEmptyComponent={<Text style={styles.empty}>No bookings in this filter.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate("BookingDetail", { booking: item })}
          >
            <View style={styles.row}>
              <Text style={styles.lab}>{item.lab_name || `Lab #${item.lab_id}`}</Text>
              <StatusChip status={item.status} />
            </View>
            <Text style={styles.tech}>{item.technique} · {item.urgency}</Text>
            {item.result_file_url ? (
              <Text style={styles.resultReady}>Result ready — tap to view / download</Text>
            ) : null}
            <Text style={styles.date}>
              {item.created_at ? new Date(item.created_at).toLocaleString() : ""}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  filterBar: { maxHeight: 52, marginTop: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 36,
    justifyContent: "center",
  },
  filterActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterText: { fontSize: 12, color: COLORS.subtext, fontWeight: "600" },
  filterTextActive: { color: COLORS.white },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  lab: { fontSize: 16, fontWeight: "700", color: COLORS.text, flex: 1, marginRight: 8 },
  tech: { color: COLORS.subtext, marginTop: 6, fontSize: 13 },
  resultReady: { color: COLORS.mint, fontWeight: "700", marginTop: 6, fontSize: 12 },
  date: { color: COLORS.subtext, marginTop: 4, fontSize: 11 },
  empty: { textAlign: "center", color: COLORS.subtext, marginTop: 40 },
});
