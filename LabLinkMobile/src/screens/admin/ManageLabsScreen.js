import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import LabCard from "../../components/LabCard";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

async function confirmAction(title, message) {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && typeof window.confirm === "function") {
      return window.confirm(`${title}\n\n${message}`);
    }
    return true;
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      { text: "Confirm", onPress: () => resolve(true) },
    ]);
  });
}

export default function ManageLabsScreen() {
  const [labs, setLabs] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("PENDING");
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get("/admin/labs");
      setLabs(Array.isArray(data) ? data : []);
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const runAction = async (lab, action) => {
    const label = action === "approve" ? "Approve" : "Reject";
    const ok = await confirmAction(
      `${label} lab?`,
      `${label} “${lab.name}” in ${lab.city}?`
    );
    if (!ok) return;

    setBusyId(lab.id);
    try {
      // PUT is the original endpoint; POST is also supported after backend reload
      let updated;
      try {
        const res = await api.put(`/admin/labs/${lab.id}/${action}`);
        updated = res.data;
      } catch (_) {
        const res = await api.post(`/admin/labs/${lab.id}/${action}`);
        updated = res.data;
      }

      const nextStatus = updated?.status || (action === "approve" ? "APPROVED" : "REJECTED");

      // Update list immediately so UI reflects approval without waiting
      setLabs((prev) =>
        prev.map((l) => (l.id === lab.id ? { ...l, ...updated, status: nextStatus } : l))
      );
      setFilter(nextStatus);

      if (Platform.OS === "web") {
        // window.alert is reliable on web
        if (typeof window !== "undefined") {
          window.alert(`Lab ${nextStatus.toLowerCase()} successfully.`);
        }
      } else {
        Alert.alert("Done", `Lab is now ${nextStatus}.`);
      }
    } catch (e) {
      Alert.alert("Error", e.message || "Could not update lab status.");
    } finally {
      setBusyId(null);
    }
  };

  const filtered =
    filter === "ALL" ? labs : labs.filter((l) => String(l.status || "").toUpperCase() === filter);
  const pendingCount = labs.filter(
    (l) => String(l.status || "").toUpperCase() === "PENDING"
  ).length;

  return (
    <View style={styles.screen}>
      <Text style={styles.hint}>
        {pendingCount} lab{pendingCount === 1 ? "" : "s"} waiting for certification
      </Text>
      <View style={styles.filters}>
        {["PENDING", "APPROVED", "REJECTED", "ALL"].map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.chip, filter === f && styles.chipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>{f}</Text>
          </TouchableOpacity>
        ))}
      </View>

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
        ListEmptyComponent={
          <Text style={styles.empty}>
            {filter === "PENDING"
              ? "No pending labs. New registrations will appear here."
              : "No labs in this filter."}
          </Text>
        }
        renderItem={({ item }) => {
          const status = String(item.status || "").toUpperCase();
          const isBusy = busyId === item.id;
          return (
            <View style={styles.block}>
              <LabCard lab={{ ...item, status }} showStatus />
              <Text style={styles.meta}>Techniques: {item.techniques || "—"}</Text>
              <Text style={styles.meta}>
                Rating ★ {item.reliability_score ?? 0} · Owner #{item.owner_id}
              </Text>

              {status === "PENDING" || status === "REJECTED" ? (
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={[styles.approve, isBusy && styles.disabled]}
                    disabled={!!busyId}
                    onPress={() => runAction(item, "approve")}
                  >
                    {isBusy ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={styles.actionText}>
                        {status === "REJECTED" ? "Re-approve" : "Approve"}
                      </Text>
                    )}
                  </TouchableOpacity>
                  {status === "PENDING" ? (
                    <TouchableOpacity
                      style={[styles.reject, isBusy && styles.disabled]}
                      disabled={!!busyId}
                      onPress={() => runAction(item, "reject")}
                    >
                      <Text style={styles.actionText}>Reject</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : (
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={[styles.reject, isBusy && styles.disabled]}
                    disabled={!!busyId}
                    onPress={() => runAction(item, "reject")}
                  >
                    <Text style={styles.actionText}>Revoke / Reject</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  hint: {
    paddingHorizontal: 16,
    paddingTop: 12,
    fontWeight: "700",
    color: COLORS.mint,
    fontSize: 13,
  },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 16, paddingBottom: 0 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.subtext, fontWeight: "600" },
  chipTextActive: { color: COLORS.white },
  empty: { textAlign: "center", color: COLORS.subtext, marginTop: 40, paddingHorizontal: 20 },
  block: { marginBottom: 8 },
  meta: {
    color: COLORS.subtext,
    fontSize: 12,
    marginTop: -6,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  actions: { flexDirection: "row", gap: 10, marginBottom: 14 },
  approve: {
    flex: 1,
    backgroundColor: COLORS.success,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  reject: {
    flex: 1,
    backgroundColor: COLORS.danger,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  disabled: { opacity: 0.5 },
  actionText: { color: COLORS.white, fontWeight: "700" },
});
