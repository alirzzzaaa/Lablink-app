import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { COLORS, STATUS_COLORS, statusLabel, labLocationLabel } from "../utils/constants";

export default function LabCard({ lab, onPress, showStatus }) {
  const techniques =
    typeof lab.techniques === "string"
      ? lab.techniques
      : Array.isArray(lab.techniques)
      ? lab.techniques.join(", ")
      : "";

  const body = (
    <>
      <View style={styles.header}>
        <Text style={styles.name} numberOfLines={1}>
          {lab.name}
        </Text>
        {showStatus ? (
          <View
            style={[
              styles.badge,
              { backgroundColor: (STATUS_COLORS[lab.status] || COLORS.subtext) + "22" },
            ]}
          >
            <Text style={[styles.badgeText, { color: STATUS_COLORS[lab.status] || COLORS.subtext }]}>
              {statusLabel(lab.status)}
            </Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.sub} numberOfLines={2}>
        {labLocationLabel(lab)}
        {lab.lab_type ? ` · ${lab.lab_type}` : ""}
      </Text>

      <View style={styles.row}>
        <Text style={styles.meta}>★ {lab.reliability_score?.toFixed?.(1) ?? lab.reliability_score ?? "—"}</Text>
        <Text style={styles.meta}>Rs {lab.price_per_test ?? "—"}</Text>
        <Text style={styles.meta}>{lab.turnaround_days ?? "—"} days</Text>
      </View>

      {techniques ? (
        <Text style={styles.techniques} numberOfLines={1}>
          {techniques}
        </Text>
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.85}>
        {body}
      </TouchableOpacity>
    );
  }

  return <View style={styles.card}>{body}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#1A365D",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  name: { fontSize: 16, fontWeight: "700", color: COLORS.text, flex: 1, marginRight: 8 },
  sub: { fontSize: 13, color: COLORS.subtext, marginTop: 4 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 10 },
  meta: {
    fontSize: 12,
    color: COLORS.primary,
    fontWeight: "700",
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  techniques: { fontSize: 12, color: COLORS.subtext, marginTop: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: "700" },
});
