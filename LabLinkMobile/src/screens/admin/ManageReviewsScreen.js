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

export default function ManageReviewsScreen() {
  const [reviews, setReviews] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/admin/reviews");
      setReviews(data || []);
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
      : "—";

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
          <Text style={styles.title}>Student feedback</Text>
          <Text style={styles.sub}>
            {reviews.length} reviews · platform avg ★ {avg}
          </Text>
        </View>
      }
      ListEmptyComponent={
        <Text style={styles.empty}>
          No reviews yet. Students can rate labs after a booking is completed.
        </Text>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.lab}>{item.lab_name || `Lab #${item.lab_id}`}</Text>
            <Stars rating={item.rating} />
          </View>
          <Text style={styles.student}>
            by {item.student_name || "Student"} · booking #{item.booking_id}
          </Text>
          {item.comment ? <Text style={styles.comment}>{item.comment}</Text> : null}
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
  lab: { fontWeight: "800", color: COLORS.text, flex: 1, marginRight: 8 },
  stars: { color: "#D97706", fontWeight: "700", letterSpacing: 1 },
  student: { color: COLORS.subtext, fontSize: 12, marginTop: 6 },
  comment: { color: COLORS.text, marginTop: 8, lineHeight: 19, fontSize: 14 },
});
