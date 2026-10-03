import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Alert } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import InputField from "../../components/InputField";
import CustomButton from "../../components/CustomButton";
import { StatusChip } from "../../components/StatusTimeline";
import api from "../../services/api";
import { COLORS } from "../../utils/constants";

export default function LabProfileScreen({ navigation }) {
  const { logout } = useAuth();
  const [lab, setLab] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(false);
  const [missing, setMissing] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/lab/me");
      setLab(data);
      setForm({
        name: data.name,
        city: data.city,
        address: data.address || "",
        techniques: data.techniques,
        description: data.description || "",
        price_per_test: String(data.price_per_test ?? ""),
        turnaround_days: String(data.turnaround_days ?? ""),
      });
      setMissing(false);
    } catch (_) {
      setMissing(true);
    }
  };

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const save = async () => {
    setLoading(true);
    try {
      const { data } = await api.patch("/lab/me", {
        name: form.name.trim(),
        city: form.city.trim(),
        address: form.address.trim() || form.city.trim(),
        techniques: form.techniques.trim(),
        description: form.description.trim() || null,
        price_per_test: Number(form.price_per_test) || 0,
        turnaround_days: Number(form.turnaround_days) || 7,
      });
      setLab(data);
      Alert.alert("Saved", "Lab details updated.");
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  if (missing) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>No lab registered</Text>
        <CustomButton title="Register Lab" onPress={() => navigation.navigate("LabRegister")} />
        <CustomButton title="Logout" variant="danger" outline onPress={logout} />
      </View>
    );
  }

  if (!form) {
    return (
      <View style={styles.center}>
        <Text style={styles.sub}>Loading…</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.head}>
        <Text style={styles.title}>{lab?.name}</Text>
        <StatusChip status={lab?.status} />
      </View>

      <InputField label="Lab name" value={form.name} onChangeText={set("name")} />
      <InputField label="City" value={form.city} onChangeText={set("city")} />
      <InputField
        label="Exact location / area"
        value={form.address}
        onChangeText={set("address")}
        placeholder="e.g. Blue Area, F-7 Markaz"
      />
      <InputField label="Techniques" value={form.techniques} onChangeText={set("techniques")} />
      <InputField label="Description" value={form.description} onChangeText={set("description")} multiline />
      <InputField label="Price per test" value={form.price_per_test} onChangeText={set("price_per_test")} keyboardType="numeric" />
      <InputField label="Turnaround days" value={form.turnaround_days} onChangeText={set("turnaround_days")} keyboardType="numeric" />

      <CustomButton title="Save changes" onPress={save} loading={loading} />
      <CustomButton
        title="View student reviews"
        variant="secondary"
        onPress={() => navigation.navigate("LabReviews")}
      />
      <CustomButton title="Logout" variant="danger" outline onPress={logout} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  container: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: 'transparent' },
  head: { marginBottom: 16 },
  title: { fontSize: 22, fontWeight: "800", color: COLORS.text, marginBottom: 8 },
  sub: { color: COLORS.subtext },
});
