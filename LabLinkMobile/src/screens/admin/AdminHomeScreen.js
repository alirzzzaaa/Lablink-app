import React, { useCallback, useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import { StatCard } from "../../components/CustomButton";
import CustomButton from "../../components/CustomButton";
import { ActionTile, PageHeader } from "../../components/UiKit";
import { FadeIn } from "../../components/Motion";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

export default function AdminHomeScreen({ navigation }) {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/admin/stats");
      setStats(data);
    } catch (_) {}
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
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
      <PageHeader
        title={`Admin · ${user?.full_name || ""}`}
        subtitle="Certify labs, manage users, and monitor feedback"
        badge="Admin"
      />

      <View style={styles.statsRow}>
        <StatCard label="Users" value={stats?.total_users ?? "—"} delay={40} />
        <StatCard label="Labs" value={stats?.total_labs ?? "—"} color={COLORS.mint} delay={90} />
      </View>
      <View style={styles.statsRow}>
        <StatCard
          label="Pending"
          value={stats?.pending_labs ?? "—"}
          color={COLORS.warning}
          delay={120}
        />
        <StatCard
          label="Reviews"
          value={stats?.total_reviews ?? "—"}
          color={COLORS.success}
          delay={160}
        />
        <StatCard
          label="Avg ★"
          value={stats?.avg_rating ?? "—"}
          color={COLORS.primary}
          delay={200}
        />
      </View>

      <FadeIn delay={180}>
        <ActionTile
          title="Certify Labs"
          subtitle={
            stats?.pending_labs
              ? `${stats.pending_labs} waiting for approval`
              : "Approve or reject pending labs"
          }
          onPress={() => navigation.navigate("ManageLabs")}
        />
      </FadeIn>
      <FadeIn delay={240}>
        <ActionTile
          title="Students & Lab owners"
          subtitle={`${stats?.total_students ?? 0} students · ${stats?.total_lab_owners ?? 0} lab owners`}
          color={COLORS.primaryDark}
          onPress={() => navigation.navigate("ManageUsers")}
        />
      </FadeIn>
      <FadeIn delay={300}>
        <ActionTile
          title="All Bookings"
          subtitle="Monitor and update order status"
          color={COLORS.mint}
          onPress={() => navigation.navigate("ManageBookings")}
        />
      </FadeIn>
      <FadeIn delay={360}>
        <ActionTile
          title="Feedback & Ratings"
          subtitle="Student reviews of certified labs"
          color={COLORS.success}
          onPress={() => navigation.navigate("ManageReviews")}
        />
      </FadeIn>

      <FadeIn delay={420}>
        <CustomButton
          title="Logout"
          variant="danger"
          outline
          onPress={logout}
          style={{ marginTop: 16 }}
        />
      </FadeIn>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  container: { padding: 20, paddingBottom: 48 },
  statsRow: { flexDirection: "row", marginHorizontal: -4, marginBottom: 10 },
});
