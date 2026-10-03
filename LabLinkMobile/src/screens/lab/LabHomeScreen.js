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
import CustomButton from "../../components/CustomButton";
import { StatusChip } from "../../components/StatusTimeline";
import { ActionTile, PageHeader, SectionHeader, SurfaceCard } from "../../components/UiKit";
import { FadeIn } from "../../components/Motion";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

export default function LabHomeScreen({ navigation }) {
  const { user } = useAuth();
  const [lab, setLab] = useState(null);
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [missing, setMissing] = useState(false);

  const load = async () => {
    try {
      const [labRes, statsRes, bookRes] = await Promise.all([
        api.get("/lab/me"),
        api.get("/lab/stats"),
        api.get("/lab/bookings"),
      ]);
      setLab(labRes.data);
      setStats(statsRes.data);
      setBookings((bookRes.data || []).slice(0, 5));
      setMissing(false);
    } catch (e) {
      if (e.message?.includes("No lab") || e.message?.includes("404")) {
        setMissing(true);
        setLab(null);
      }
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

  if (missing) {
    return (
      <View style={styles.center}>
        <PageHeader
          title="Register your lab"
          subtitle="Submit lab details for admin certification to start receiving bids."
        />
        <CustomButton title="Register Lab" onPress={() => navigation.navigate("LabRegister")} />
      </View>
    );
  }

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
        title={`Hello, ${user?.full_name?.split(" ")[0] || "Lab"}`}
        subtitle={lab?.name || "Your lab dashboard"}
        badge={lab?.status || "Lab"}
      />
      {lab ? (
        <View style={{ marginBottom: 12 }}>
          <StatusChip status={lab.status} />
        </View>
      ) : null}

      <View style={styles.statsRow}>
        <StatCard label="Total" value={stats?.total_bookings ?? "—"} delay={40} />
        <StatCard label="Pending" value={stats?.pending_bookings ?? "—"} color={COLORS.warning} delay={90} />
        <StatCard label="Active" value={stats?.active_bookings ?? "—"} color={COLORS.mint} delay={140} />
      </View>

      <FadeIn delay={160}>
        <ActionTile
          title="Bid on open requests"
          subtitle={
            lab?.status === "APPROVED"
              ? "Win new student orders"
              : lab?.status === "PENDING"
              ? "Available after admin approval"
              : "Lab must be certified first"
          }
          onPress={() => navigation.navigate("OpenRequests")}
        />
      </FadeIn>
      <FadeIn delay={200}>
        <ActionTile
          title="Student reviews"
          subtitle={`★ ${lab?.reliability_score ?? "—"} · feedback on your lab`}
          color={COLORS.success}
          onPress={() => navigation.navigate("LabReviews")}
        />
      </FadeIn>
      <FadeIn delay={220}>
        <View style={styles.quickRow}>
          <ActionTile
            title="My bids"
            subtitle="Track offers"
            color={COLORS.primaryDark}
            style={styles.half}
            onPress={() => navigation.navigate("MyBids")}
          />
          <ActionTile
            title="Bookings"
            subtitle="Update status"
            color={COLORS.mint}
            style={styles.half}
            onPress={() => navigation.navigate("LabBookings")}
          />
        </View>
      </FadeIn>

      <SectionHeader
        title="Incoming bookings"
        actionLabel="All"
        onAction={() => navigation.navigate("LabBookings")}
      />

      {bookings.length === 0 ? (
        <FadeIn delay={280}>
          <SurfaceCard>
            <Text style={styles.empty}>No bookings yet. Bid on open requests to get started.</Text>
          </SurfaceCard>
        </FadeIn>
      ) : (
        bookings.map((b, i) => (
          <FadeIn key={b.id} delay={280 + i * 60} distance={10}>
            <SurfaceCard style={styles.rowCard}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.cardTitle}>{b.student_name || "Student"}</Text>
                <Text style={styles.cardSub}>{b.technique}</Text>
              </View>
              <StatusChip status={b.status} />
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
  center: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: "transparent" },
  statsRow: { flexDirection: "row", marginHorizontal: -4, marginBottom: 12 },
  quickRow: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  empty: { color: COLORS.subtext, textAlign: "center", lineHeight: 20 },
  rowCard: { flexDirection: "row", alignItems: "center" },
  cardTitle: { fontWeight: "700", color: COLORS.text },
  cardSub: { color: COLORS.subtext, fontSize: 12, marginTop: 3 },
});
