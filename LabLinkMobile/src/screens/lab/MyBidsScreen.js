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
import { StatusChip } from "../../components/StatusTimeline";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

export default function MyBidsScreen() {
  const [bids, setBids] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/lab/bids");
      setBids(data || []);
    } catch (e) {
      Alert.alert("Error", e.message);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      data={bids}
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
      ListEmptyComponent={<Text style={styles.empty}>You haven’t placed any bids yet.</Text>}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>Request #{item.request_id}</Text>
            <StatusChip status={item.status} />
          </View>
          <Text style={styles.price}>Rs {item.price} · {item.turnaround_days} days</Text>
          {item.message ? <Text style={styles.msg}>{item.message}</Text> : null}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  empty: { textAlign: "center", color: COLORS.subtext, marginTop: 40 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontWeight: "800", color: COLORS.text },
  price: { color: COLORS.mint, fontWeight: "700", marginTop: 8, fontSize: 16 },
  msg: { color: COLORS.subtext, marginTop: 6, fontSize: 13 },
});
