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
import { StatusChip } from "../../components/StatusTimeline";
import CustomButton from "../../components/CustomButton";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

export default function OpenRequestsScreen({ navigation }) {
  const [requests, setRequests] = useState([]);
  const [lab, setLab] = useState(null);
  const [labState, setLabState] = useState("loading"); // loading | missing | pending | rejected | approved
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      let labData = null;
      try {
        const me = await api.get("/lab/me");
        labData = me.data;
        setLab(labData);
        if (labData.status === "APPROVED") setLabState("approved");
        else if (labData.status === "REJECTED") setLabState("rejected");
        else setLabState("pending");
      } catch (e) {
        setLab(null);
        setLabState("missing");
        setRequests([]);
        return;
      }

      if (labData.status !== "APPROVED") {
        setRequests([]);
        return;
      }

      const { data } = await api.get("/lab/requests/open");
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

  const emptyMessage = () => {
    if (labState === "missing") {
      return "Register your lab and wait for admin approval before bidding.";
    }
    if (labState === "pending") {
      return "Your lab is pending certification. An admin must approve it before you can see requests and bid.";
    }
    if (labState === "rejected") {
      return "Your lab registration was rejected. Update your profile or contact an admin.";
    }
    return "No open student requests right now. Pull to refresh.";
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      data={labState === "approved" ? requests : []}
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
        <View>
          <Text style={styles.header}>
            Open student requests — bid with your price & turnaround
          </Text>
          {labState === "pending" ? (
            <View style={[styles.banner, styles.bannerWarn]}>
              <Text style={styles.bannerTitle}>Waiting for admin approval</Text>
              <Text style={styles.bannerBody}>
                Lab “{lab?.name}” is PENDING. You cannot bid until an admin certifies your lab.
              </Text>
            </View>
          ) : null}
          {labState === "rejected" ? (
            <View style={[styles.banner, styles.bannerDanger]}>
              <Text style={styles.bannerTitle}>Lab rejected</Text>
              <Text style={styles.bannerBody}>
                Update your details on Profile, or ask admin to re-approve after review.
              </Text>
              <CustomButton
                title="Open lab profile"
                variant="secondary"
                onPress={() => navigation.navigate("LabProfile")}
              />
            </View>
          ) : null}
          {labState === "missing" ? (
            <View style={[styles.banner, styles.bannerWarn]}>
              <Text style={styles.bannerTitle}>No lab registered</Text>
              <Text style={styles.bannerBody}>
                Submit your lab for certification first.
              </Text>
              <CustomButton
                title="Register lab"
                onPress={() => navigation.navigate("LabRegister")}
              />
            </View>
          ) : null}
          {labState === "approved" ? (
            <Text style={styles.approvedHint}>
              Certified · ★ {lab?.reliability_score ?? "—"} · ready to bid
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>{emptyMessage()}</Text>}
      renderItem={({ item }) => (
        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate("SubmitBid", { request: item })}
        >
          <View style={styles.row}>
            <Text style={styles.title}>{item.technique}</Text>
            <StatusChip status={item.status} />
          </View>
          <Text style={styles.sub}>
            {item.student_name || "Student"} · {item.city || "Any city"} · {item.urgency}
          </Text>
          {item.budget_max != null ? (
            <Text style={styles.budget}>Student budget up to Rs {item.budget_max}</Text>
          ) : null}
          <Text style={styles.cta}>Tap to place / update bid →</Text>
        </TouchableOpacity>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  header: { fontWeight: "700", color: COLORS.text, marginBottom: 12, fontSize: 14 },
  approvedHint: {
    color: COLORS.mint,
    fontWeight: "700",
    marginBottom: 10,
    fontSize: 12,
  },
  banner: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
  },
  bannerWarn: {
    backgroundColor: COLORS.warningSoft || "#FFF7ED",
    borderColor: "#FDBA74",
  },
  bannerDanger: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: "#FCA5A5",
  },
  bannerTitle: { fontWeight: "800", color: COLORS.text, marginBottom: 4 },
  bannerBody: { color: COLORS.subtext, fontSize: 13, lineHeight: 18, marginBottom: 8 },
  empty: { textAlign: "center", color: COLORS.subtext, marginTop: 24, paddingHorizontal: 12 },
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
  budget: { color: COLORS.mint, fontWeight: "700", marginTop: 6, fontSize: 12 },
  cta: { color: COLORS.primary, fontWeight: "700", marginTop: 10, fontSize: 13 },
});
