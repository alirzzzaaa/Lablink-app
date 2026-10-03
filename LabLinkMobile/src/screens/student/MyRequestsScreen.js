import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import CustomButton from "../../components/CustomButton";
import { StatusChip } from "../../components/StatusTimeline";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

export default function MyRequestsScreen({ navigation }) {
  const [requests, setRequests] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/student/requests");
      setRequests(data || []);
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
    <View style={styles.screen}>
      <View style={styles.top}>
        <CustomButton
          title="+ New test request"
          onPress={() => navigation.navigate("CreateRequest")}
        />
      </View>

      <FlatList
        data={requests}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 40 }}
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
            No requests yet. Post a test need and labs will bid on it.
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => navigation.navigate("RequestDetail", { requestId: item.id })}
          >
            <View style={styles.row}>
              <Text style={styles.title}>{item.technique}</Text>
              <StatusChip status={item.status} />
            </View>
            <Text style={styles.sub}>
              {item.city || "Any city"} · {item.urgency}
              {item.budget_max != null ? ` · Max Rs ${item.budget_max}` : ""}
            </Text>
            <Text style={styles.bids}>
              {item.bid_count || 0} bid{(item.bid_count || 0) === 1 ? "" : "s"}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  top: { paddingHorizontal: 16, paddingTop: 12 },
  empty: { textAlign: "center", color: COLORS.subtext, marginTop: 40, paddingHorizontal: 24 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "800", color: COLORS.text, flex: 1, marginRight: 8 },
  sub: { color: COLORS.subtext, marginTop: 6, fontSize: 13 },
  bids: { color: COLORS.mint, fontWeight: "700", marginTop: 8, fontSize: 13 },
});
