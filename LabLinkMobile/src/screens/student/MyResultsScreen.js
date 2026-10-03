import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { StatusChip } from "../../components/StatusTimeline";
import CustomButton from "../../components/CustomButton";
import api from "../../services/api";
import {
  alertResultError,
  downloadBookingResult,
  viewBookingResult,
} from "../../services/resultFiles";
import { COLORS, RADIUS, SHADOW } from "../../utils/constants";

export default function MyResultsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get("/student/bookings");
      const withResults = (data || []).filter((b) => !!b.result_file_url);
      setBookings(withResults);
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const run = async (booking, action) => {
    setBusyId(`${booking.id}-${action}`);
    try {
      if (action === "view") await viewBookingResult(booking);
      else await downloadBookingResult(booking);
    } catch (e) {
      alertResultError(e);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.container}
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
        <View style={styles.head}>
          <Text style={styles.title}>My test results</Text>
          <Text style={styles.sub}>
            When a lab uploads your report, it appears here. You can view or download it anytime.
          </Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No results yet</Text>
          <Text style={styles.emptyBody}>
            Labs upload digital reports after testing. Check Track Orders for booking status, then
            pull to refresh here.
          </Text>
          <CustomButton
            title="Go to Track Orders"
            onPress={() => navigation.navigate("StudentTabs", { screen: "Bookings" })}
          />
        </View>
      }
      renderItem={({ item }) => {
        const viewing = busyId === `${item.id}-view`;
        const downloading = busyId === `${item.id}-download`;
        return (
          <View style={[styles.card, SHADOW.soft]}>
            <View style={styles.row}>
              <Text style={styles.lab} numberOfLines={1}>
                {item.lab_name || `Lab #${item.lab_id}`}
              </Text>
              <StatusChip status={item.status} />
            </View>
            <Text style={styles.tech}>{item.technique}</Text>
            <Text style={styles.file}>📄 {item.result_file_name || "Lab report"}</Text>

            <View style={styles.actions}>
              <TouchableOpacity
                style={[styles.btn, styles.viewBtn]}
                onPress={() => run(item, "view")}
                disabled={!!busyId}
              >
                {viewing ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.btnText}>View / review</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.dlBtn]}
                onPress={() => run(item, "download")}
                disabled={!!busyId}
              >
                {downloading ? (
                  <ActivityIndicator color={COLORS.primary} />
                ) : (
                  <Text style={styles.dlText}>Download</Text>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate("BookingDetail", { booking: item })}
            >
              <Text style={styles.link}>Open order details →</Text>
            </TouchableOpacity>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  container: { padding: 16, paddingBottom: 48 },
  head: { marginBottom: 14 },
  title: { fontSize: 22, fontWeight: "800", color: COLORS.text },
  sub: { color: COLORS.subtext, marginTop: 6, lineHeight: 19, fontSize: 13 },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 12,
  },
  emptyTitle: { fontWeight: "800", color: COLORS.text, textAlign: "center", fontSize: 16 },
  emptyBody: {
    color: COLORS.subtext,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 12,
    lineHeight: 19,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  lab: { fontWeight: "800", color: COLORS.text, flex: 1, marginRight: 8, fontSize: 16 },
  tech: { color: COLORS.subtext, marginTop: 6, fontSize: 13 },
  file: { color: COLORS.mint, fontWeight: "700", marginTop: 10, fontSize: 13 },
  actions: { flexDirection: "row", gap: 10, marginTop: 14 },
  btn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  viewBtn: { backgroundColor: COLORS.primary },
  dlBtn: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  btnText: { color: COLORS.white, fontWeight: "800" },
  dlText: { color: COLORS.primary, fontWeight: "800" },
  link: { color: COLORS.primary, fontWeight: "700", marginTop: 12, fontSize: 13 },
});
