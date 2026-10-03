import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Alert } from "react-native";
import InputField from "../../components/InputField";
import CustomButton from "../../components/CustomButton";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

export default function SubmitBidScreen({ route, navigation }) {
  const request = route.params?.request;
  const [price, setPrice] = useState(
    request?.budget_max != null ? String(request.budget_max) : ""
  );
  const [days, setDays] = useState("7");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [guide, setGuide] = useState(null);

  useEffect(() => {
    if (!request?.technique) return;
    (async () => {
      try {
        const { data } = await api.get("/techniques", {
          params: { urgency: request.urgency || "NORMAL" },
        });
        const match = (data.techniques || []).find(
          (t) => t.name.toLowerCase() === request.technique.toLowerCase()
        );
        setGuide(match || null);
        if (match && !request.budget_max) {
          setPrice(String(match.estimated_price));
        }
        if (match?.typical_days) setDays(String(match.typical_days));
      } catch (_) {}
    })();
  }, [request?.technique, request?.urgency]);

  if (!request) {
    return (
      <View style={styles.center}>
        <Text>Request not found</Text>
      </View>
    );
  }

  const submit = async () => {
    if (!price || Number(price) <= 0) {
      Alert.alert("Required", "Enter a valid bid price.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/lab/bids", {
        request_id: request.id,
        price: Number(price),
        turnaround_days: Number(days) || 7,
        message: message.trim() || null,
      });
      Alert.alert("Bid submitted", "The student can now choose your offer.", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Text style={styles.title}>{request.technique}</Text>
        <Text style={styles.sub}>
          {request.student_name || "Student"} · {request.city || "Any city"} · {request.urgency}
        </Text>
        {request.notes ? <Text style={styles.notes}>{request.notes}</Text> : null}
        {request.budget_max != null ? (
          <Text style={styles.budget}>Student max budget: Rs {request.budget_max}</Text>
        ) : null}
      </View>

      {guide ? (
        <View style={styles.guide}>
          <Text style={styles.guideTitle}>Platform price guide</Text>
          <Text style={styles.guideText}>
            Min (Normal): Rs {guide.min_price} · For {request.urgency}: Rs {guide.estimated_price}
          </Text>
          <Text style={styles.guideHint}>Your bid can be higher or lower than this guide.</Text>
        </View>
      ) : null}

      <InputField
        label="Your bid price (Rs)"
        value={price}
        onChangeText={setPrice}
        keyboardType="numeric"
        placeholder="e.g. 4500"
      />
      <InputField
        label="Turnaround days"
        value={days}
        onChangeText={setDays}
        keyboardType="numeric"
        placeholder="e.g. 5"
      />
      <InputField
        label="Message to student"
        value={message}
        onChangeText={setMessage}
        placeholder="Why choose your lab…"
        multiline
      />

      <CustomButton title="Submit bid" onPress={submit} loading={loading} variant="mint" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  title: { fontSize: 20, fontWeight: "800", color: COLORS.text },
  sub: { color: COLORS.subtext, marginTop: 6 },
  notes: { color: COLORS.text, marginTop: 10, fontSize: 13 },
  budget: { color: COLORS.mint, fontWeight: "700", marginTop: 8 },
  guide: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  guideTitle: { fontWeight: "800", color: COLORS.text },
  guideText: { color: COLORS.primary, fontWeight: "700", marginTop: 4 },
  guideHint: { color: COLORS.subtext, fontSize: 12, marginTop: 4 },
});
