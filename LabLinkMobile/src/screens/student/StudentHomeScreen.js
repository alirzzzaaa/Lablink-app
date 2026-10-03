import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import { StatCard } from "../../components/CustomButton";
import { StatusChip } from "../../components/StatusTimeline";
import { ActionTile, PageHeader, SectionHeader, SurfaceCard } from "../../components/UiKit";
import { FadeIn, PressScale } from "../../components/Motion";
import api from "../../services/api";
import { COLORS, RADIUS } from "../../utils/constants";

export default function StudentHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [requests, setRequests] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [s, r] = await Promise.all([
        api.get("/student/stats"),
        api.get("/student/requests"),
      ]);
      setStats(s.data);
      setRequests((r.data || []).slice(0, 5));
    } catch (_) {}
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

  const firstName = user?.full_name?.split(" ")[0] || "there";

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
      }
    >
      <PageHeader
        title={`Hello, ${firstName}`}
        subtitle="Request tests, compare lab bids, and track your samples in one place."
        badge="Student"
      />

      <View style={styles.statsRow}>
        <StatCard label="Bookings" value={stats?.total_bookings ?? "—"} color={COLORS.primary} delay={40} />
        <StatCard label="Active" value={stats?.active_orders ?? "—"} color={COLORS.mint} delay={90} />
        <StatCard label="Done" value={stats?.completed_orders ?? "—"} color={COLORS.success} delay={140} />
      </View>

      <FadeIn delay={160}>
        <ActionTile
          title="Request a Test"
          subtitle="Choose from the catalog · labs will bid"
          color={COLORS.primary}
          onPress={() => navigation.navigate("CreateRequest")}
        />
      </FadeIn>

      <FadeIn delay={220}>
        <View style={styles.quickRow}>
          <ActionTile
            title="My Requests"
            subtitle="Compare bids"
            color={COLORS.primaryDark}
            style={styles.half}
            onPress={() => navigation.navigate("Requests")}
          />
          <ActionTile
            title="Track Orders"
            subtitle="Live status"
            color={COLORS.mint}
            style={styles.half}
            onPress={() => navigation.navigate("Bookings")}
          />
        </View>
      </FadeIn>

      <FadeIn delay={250}>
        <ActionTile
          title="My Results"
          subtitle="View & download lab reports"
          color={COLORS.success}
          onPress={() => navigation.navigate("MyResults")}
        />
      </FadeIn>

      <FadeIn delay={280}>
        <PressScale onPress={() => navigation.navigate("Search")}>
          <View style={styles.mapHint}>
            <Text style={styles.mapHintTitle}>Browse labs</Text>
            <Text style={styles.mapHintSub}>Find certified labs near you →</Text>
          </View>
        </PressScale>
      </FadeIn>

      <SectionHeader
        title="Recent requests"
        actionLabel="See all"
        onAction={() => navigation.navigate("Requests")}
      />

      {requests.length === 0 ? (
        <FadeIn delay={320}>
          <SurfaceCard>
            <Text style={styles.emptyText}>
              No requests yet. Tap “Request a Test” to get started.
            </Text>
          </SurfaceCard>
        </FadeIn>
      ) : (
        requests.map((r, i) => (
          <FadeIn key={r.id} delay={300 + i * 60} distance={10}>
            <SurfaceCard
              onPress={() => navigation.navigate("RequestDetail", { requestId: r.id })}
              style={styles.rowCard}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={styles.cardTitle} numberOfLines={1}>
                  {r.technique}
                </Text>
                <Text style={styles.cardSub}>{r.bid_count || 0} bids received</Text>
              </View>
              <StatusChip status={r.status} />
            </SurfaceCard>
          </FadeIn>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  container: { padding: 20, paddingBottom: 48 },
  statsRow: { flexDirection: "row", marginHorizontal: -4, marginBottom: 14 },
  quickRow: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  mapHint: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginTop: 4,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mapHintTitle: { fontWeight: "800", color: COLORS.text, fontSize: 15 },
  mapHintSub: { color: COLORS.primary, marginTop: 4, fontWeight: "600", fontSize: 13 },
  emptyText: { color: COLORS.subtext, textAlign: "center", lineHeight: 20 },
  rowCard: { flexDirection: "row", alignItems: "center" },
  cardTitle: { fontWeight: "700", color: COLORS.text, fontSize: 15 },
  cardSub: { color: COLORS.mint, fontSize: 12, marginTop: 3, fontWeight: "700" },
});
