import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  TouchableOpacity,
  TextInput,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

export default function ManageUsersScreen() {
  const [users, setUsers] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [q, setQ] = useState("");

  const load = async () => {
    try {
      const { data } = await api.get("/admin/users");
      setUsers(data || []);
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const filtered = useMemo(() => {
    let list = users;
    if (filter !== "ALL") list = list.filter((u) => u.role === filter);
    const term = q.trim().toLowerCase();
    if (term) {
      list = list.filter(
        (u) =>
          (u.full_name || "").toLowerCase().includes(term) ||
          (u.email || "").toLowerCase().includes(term)
      );
    }
    return list;
  }, [users, filter, q]);

  const students = users.filter((u) => u.role === "STUDENT").length;
  const labs = users.filter((u) => u.role === "LAB").length;

  return (
    <View style={styles.screen}>
      <View style={styles.stats}>
        <Text style={styles.stat}>Students {students}</Text>
        <Text style={styles.stat}>Lab owners {labs}</Text>
      </View>
      <View style={styles.filters}>
        {["ALL", "STUDENT", "LAB"].map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.chip, filter === f && styles.chipActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>
              {f === "ALL" ? "All" : f === "STUDENT" ? "Students" : "Lab owners"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <TextInput
        style={styles.search}
        placeholder="Search name or email…"
        placeholderTextColor={COLORS.subtext}
        value={q}
        onChangeText={setQ}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16, paddingTop: 8 }}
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
        ListEmptyComponent={<Text style={styles.empty}>No users found.</Text>}
        ListHeaderComponent={
          <Text style={styles.count}>{filtered.length} accounts</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.name}>{item.full_name}</Text>
              <View style={[styles.badge, item.role === "LAB" && styles.badgeLab]}>
                <Text style={styles.badgeText}>{item.role}</Text>
              </View>
            </View>
            <Text style={styles.email}>{item.email}</Text>
            <Text style={styles.id}>User ID #{item.id}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  stats: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  stat: {
    backgroundColor: COLORS.primarySoft,
    color: COLORS.primary,
    fontWeight: "800",
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    overflow: "hidden",
  },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 16, paddingBottom: 8 },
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
  search: {
    marginHorizontal: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: COLORS.text,
    backgroundColor: COLORS.card,
  },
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
  name: { fontWeight: "700", color: COLORS.text, flex: 1 },
  email: { color: COLORS.subtext, marginTop: 4, fontSize: 13 },
  id: { color: COLORS.subtext, marginTop: 4, fontSize: 11 },
  badge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeLab: { backgroundColor: COLORS.mintSoft },
  badgeText: { fontSize: 11, fontWeight: "800", color: COLORS.primary },
});
