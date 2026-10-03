import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  useWindowDimensions,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import CustomButton from "../../components/CustomButton";
import { StatusChip } from "../../components/StatusTimeline";
import api from "../../services/api";
import { COLORS, RADIUS, SHADOW } from "../../utils/constants";

async function confirmDialog(title, message, confirmLabel = "Confirm") {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && typeof window.confirm === "function") {
      return window.confirm(`${title}\n\n${message}`);
    }
    return true;
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      { text: confirmLabel, onPress: () => resolve(true) },
    ]);
  });
}

export default function RequestDetailScreen({ route, navigation }) {
  const { requestId } = route.params || {};
  const { width } = useWindowDimensions();
  const [req, setReq] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [accepting, setAccepting] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get(`/student/requests/${requestId}`);
      setReq(data);
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [requestId])
  );

  const accept = async (bid) => {
    const ok = await confirmDialog(
      "Accept this bid?",
      `${bid.lab_name || "Lab"}\nRs ${bid.price} · ${bid.turnaround_days} days\n\nThis will confirm a booking with this lab.`,
      "Accept"
    );
    if (!ok) return;

    setAccepting(bid.id);
    try {
      await api.post(`/student/requests/${requestId}/accept-bid`, { bid_id: bid.id });
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.alert("Booked! Track progress under Bookings.");
        navigation.navigate("StudentTabs", { screen: "Bookings" });
      } else {
        Alert.alert("Booked!", "Lab selected. Track progress under Bookings.", [
          {
            text: "My Bookings",
            onPress: () => navigation.navigate("StudentTabs", { screen: "Bookings" }),
          },
          { text: "OK", onPress: () => load() },
        ]);
      }
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setAccepting(null);
    }
  };

  const cancel = async () => {
    const ok = await confirmDialog(
      "Cancel request?",
      "Pending bids will be closed.",
      "Yes, cancel"
    );
    if (!ok) return;
    try {
      await api.delete(`/student/requests/${requestId}`);
      navigation.goBack();
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  if (!req) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading offers…</Text>
      </View>
    );
  }

  const canChoose = req.status === "OPEN" || req.status === "IN_BIDDING";
  const bids = req.bids || [];
  const contentWidth = Math.min(width, 560);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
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
    >
      <View style={[styles.inner, { width: contentWidth, maxWidth: "100%" }]}>
        <View style={[styles.hero, SHADOW.soft]}>
          <View style={styles.heroTop}>
            <Text style={styles.technique} numberOfLines={3}>
              {req.technique}
            </Text>
            <StatusChip status={req.status} />
          </View>
          <Text style={styles.heroSub}>
            {req.city || "Any city"} · {req.urgency}
            {req.budget_max != null ? ` · Budget Rs ${req.budget_max}` : ""}
          </Text>
          {req.notes ? <Text style={styles.notes}>{req.notes}</Text> : null}
        </View>

        <Text style={styles.section}>
          Lab offers ({bids.length})
          {canChoose ? " — pick what suits you" : ""}
        </Text>
        <Text style={styles.hint}>Sorted by lowest price first · pull to refresh</Text>

        {bids.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Waiting for labs</Text>
            <Text style={styles.sub}>
              Approved labs can bid on this request. Pull down to refresh.
            </Text>
          </View>
        ) : (
          bids.map((bid) => (
            <View key={bid.id} style={[styles.bidCard, SHADOW.soft]}>
              <View style={styles.row}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.labName} numberOfLines={2}>
                    {bid.lab_name || `Lab #${bid.lab_id}`}
                  </Text>
                  <Text style={styles.city}>
                    {bid.lab_address || bid.lab_city || "—"} · ★ {bid.reliability_score ?? "—"}
                  </Text>
                </View>
                <StatusChip status={bid.status} />
              </View>

              <View style={styles.priceRow}>
                <Text style={styles.price}>Rs {Number(bid.price).toLocaleString()}</Text>
                <View style={styles.daysPill}>
                  <Text style={styles.days}>{bid.turnaround_days} days</Text>
                </View>
              </View>

              {bid.message ? <Text style={styles.msg}>{bid.message}</Text> : null}

              {canChoose && bid.status === "PENDING" ? (
                <TouchableOpacity
                  style={[styles.acceptBtn, accepting === bid.id && styles.acceptBtnDisabled]}
                  onPress={() => accept(bid)}
                  disabled={accepting === bid.id}
                  activeOpacity={0.88}
                >
                  {accepting === bid.id ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <Text style={styles.acceptText}>Accept this offer</Text>
                  )}
                </TouchableOpacity>
              ) : null}
            </View>
          ))
        )}

        {canChoose ? (
          <CustomButton
            title="Cancel request"
            variant="danger"
            outline
            onPress={cancel}
            style={styles.cancelBtn}
          />
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    width: "100%",
    backgroundColor: "transparent",
  },
  scrollContent: {
    flexGrow: 1,
    width: "100%",
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 16,
    paddingBottom: 48,
  },
  inner: {
    alignSelf: "center",
    width: "100%",
  },
  center: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  loadingText: { color: COLORS.subtext, marginTop: 10 },
  hero: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 18,
    width: "100%",
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  technique: {
    flex: 1,
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.text,
    lineHeight: 26,
  },
  heroSub: { color: COLORS.subtext, marginTop: 10, fontSize: 13 },
  notes: { color: COLORS.text, marginTop: 10, fontSize: 13, lineHeight: 18 },
  section: { fontSize: 17, fontWeight: "800", color: COLORS.text, width: "100%" },
  hint: { color: COLORS.subtext, fontSize: 12, marginBottom: 14, marginTop: 4, width: "100%" },
  emptyCard: {
    backgroundColor: COLORS.card,
    padding: 20,
    borderRadius: RADIUS.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    width: "100%",
  },
  emptyTitle: { fontWeight: "800", color: COLORS.text, textAlign: "center", marginBottom: 6 },
  sub: { color: COLORS.subtext, textAlign: "center", lineHeight: 19 },
  bidCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    width: "100%",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  labName: { fontWeight: "800", color: COLORS.text, fontSize: 16 },
  city: { color: COLORS.subtext, marginTop: 4, fontSize: 12 },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    gap: 10,
  },
  price: { fontSize: 24, fontWeight: "800", color: COLORS.mint },
  daysPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  days: { fontSize: 13, fontWeight: "700", color: COLORS.primary },
  msg: { color: COLORS.subtext, marginTop: 10, fontSize: 13, fontStyle: "italic", lineHeight: 18 },
  acceptBtn: {
    marginTop: 14,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    width: "100%",
  },
  acceptBtnDisabled: { opacity: 0.7 },
  acceptText: { color: COLORS.white, fontWeight: "800", fontSize: 15 },
  cancelBtn: { marginTop: 8, width: "100%" },
});
