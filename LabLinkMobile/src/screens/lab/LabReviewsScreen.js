import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

function Stars({ rating }) {
  const n = Math.max(0, Math.min(5, Number(rating) || 0));
  return <Text style={styles.stars}>{"★".repeat(n)}{"☆".repeat(5 - n)}</Text>;
}

export default function LabReviewsScreen() {
  const [reviews, setReviews] = useState([]);
  const [lab, setLab] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const [me, rev] = await Promise.all([
        api.get("/lab/me").catch(() => ({ data: null })),
        api.get("/lab/reviews"),
      ]);
      setLab(me.data);
      setReviews(rev.data || []);
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const avg =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length).toFixed(1)
      : lab?.reliability_score ?? "—";

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      data={reviews}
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
          <Text style={styles.title}>Student reviews</Text>
          <Text style={styles.sub}>
            {lab?.name || "Your lab"} · ★ {avg} · {reviews.length} feedback
          </Text>
        </View>
      }
      ListEmptyComponent={
        <Text style={styles.empty}>
          No student feedback yet. Reviews appear after completed bookings.
        </Text>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.student}>{item.student_name || "Student"}</Text>
            <Stars rating={item.rating} />
          </View>
          {item.comment ? <Text style={styles.comment}>{item.comment}</Text> : (
            <Text style={styles.noComment}>No written comment</Text>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  head: { marginBottom: 14 },
  title: { fontSize: 20, fontWeight: "800", color: COLORS.text },
  sub: { color: COLORS.subtext, marginTop: 4, fontWeight: "600" },
  empty: { textAlign: "center", color: COLORS.subtext, marginTop: 40, lineHeight: 20 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  student: { fontWeight: "800", color: COLORS.text, flex: 1 },
  stars: { color: "#D97706", fontWeight: "700", letterSpacing: 1 },
  comment: { color: COLORS.text, marginTop: 8, lineHeight: 19 },
  noComment: { color: COLORS.subtext, marginTop: 8, fontSize: 13 },
});
