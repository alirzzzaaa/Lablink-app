import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import InputField from "../../components/InputField";
import CustomButton from "../../components/CustomButton";
import api from "../../services/api";
import { COLORS, LAB_TYPES } from "../../utils/constants";

export default function LabRegisterScreen({ navigation }) {
  const [form, setForm] = useState({
    name: "",
    city: "",
    address: "",
    techniques: "",
    description: "",
    price_per_test: "",
    turnaround_days: "7",
    lab_type: "University",
  });
  const [loading, setLoading] = useState(false);

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const submit = async () => {
    if (!form.name.trim() || !form.city.trim() || !form.techniques.trim()) {
      Alert.alert("Required", "Name, city, and techniques are required.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/lab/register", {
        name: form.name.trim(),
        city: form.city.trim(),
        address: form.address.trim() || form.city.trim(),
        techniques: form.techniques.trim(),
        description: form.description.trim() || null,
        price_per_test: Number(form.price_per_test) || 0,
        turnaround_days: Number(form.turnaround_days) || 7,
        lab_type: form.lab_type || "University",
        calibration_status: "Calibrated",
      });
      Alert.alert(
        "Submitted for certification",
        "An admin must approve your lab before you can bid on student requests.",
        [
          {
            text: "OK",
            onPress: () => navigation.navigate("LabTabs", { screen: "LabHome" }),
          },
        ]
      );
    } catch (e) {
      const msg = e.message || "Could not submit lab registration.";
      if (msg.toLowerCase().includes("already registered")) {
        Alert.alert(
          "Already registered",
          "Your lab profile already exists. Open Home or Profile to check status.",
          [
            {
              text: "Go to Home",
              onPress: () => navigation.navigate("LabTabs", { screen: "LabHome" }),
            },
          ]
        );
      } else if (msg.toLowerCase().includes("lab access")) {
        Alert.alert(
          "Wrong account type",
          "You must register and sign in as a Lab Owner to submit a lab for certification."
        );
      } else {
        Alert.alert("Error", msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Register your laboratory</Text>
        <Text style={styles.sub}>
          Submit details for admin certification. You can bid only after approval.
        </Text>

        <InputField
          label="Lab name *"
          value={form.name}
          onChangeText={set("name")}
          placeholder="e.g. NUST Bio Lab"
        />
        <InputField
          label="City *"
          value={form.city}
          onChangeText={set("city")}
          placeholder="Islamabad"
        />
        <InputField
          label="Exact location / area"
          value={form.address}
          onChangeText={set("address")}
          placeholder="e.g. Blue Area, F-7 Markaz"
        />
        <InputField
          label="Techniques (comma-separated) *"
          value={form.techniques}
          onChangeText={set("techniques")}
          placeholder="PCR, HPLC, ELISA, CBC"
        />
        <InputField
          label="Description"
          value={form.description}
          onChangeText={set("description")}
          placeholder="Short about your lab"
          multiline
        />
        <InputField
          label="Typical price per test (Rs)"
          value={form.price_per_test}
          onChangeText={set("price_per_test")}
          keyboardType="numeric"
        />
        <InputField
          label="Turnaround days"
          value={form.turnaround_days}
          onChangeText={set("turnaround_days")}
          keyboardType="numeric"
        />

        <Text style={styles.label}>Lab type</Text>
        <View style={styles.chips}>
          {LAB_TYPES.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.chip, form.lab_type === t && styles.chipActive]}
              onPress={() => set("lab_type")(t)}
            >
              <Text style={[styles.chipText, form.lab_type === t && styles.chipTextActive]}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <CustomButton
          title="Submit for certification"
          onPress={submit}
          loading={loading}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "transparent" },
  container: { padding: 20, paddingBottom: 40 },
  title: { fontSize: 22, fontWeight: "800", color: COLORS.text },
  sub: { color: COLORS.subtext, marginBottom: 16, marginTop: 4, lineHeight: 20 },
  label: { fontSize: 13, fontWeight: "600", color: COLORS.text, marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  chipText: { fontSize: 12, color: COLORS.subtext, fontWeight: "600" },
  chipTextActive: { color: COLORS.primary },
});
