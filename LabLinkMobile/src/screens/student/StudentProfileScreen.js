import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Alert } from "react-native";
import { useAuth } from "../../context/AuthContext";
import InputField from "../../components/InputField";
import CustomButton from "../../components/CustomButton";
import { COLORS, PASSWORD_HINT, isStrongPassword } from "../../utils/constants";

export default function StudentProfileScreen({ navigation }) {
  const { user, updateProfile, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const save = async () => {
    if (!fullName.trim()) {
      Alert.alert("Required", "Name cannot be empty.");
      return;
    }
    if (password.trim() && !isStrongPassword(password.trim())) {
      Alert.alert("Weak password", PASSWORD_HINT);
      return;
    }
    setLoading(true);
    try {
      const payload = { full_name: fullName.trim() };
      if (password.trim()) payload.password = password.trim();
      await updateProfile(payload);
      setPassword("");
      Alert.alert("Saved", "Profile updated.");
    } catch (e) {
      Alert.alert("Error", e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {(user?.full_name || "U").charAt(0).toUpperCase()}
        </Text>
      </View>
      <Text style={styles.role}>{user?.role}</Text>

      <View style={styles.card}>
        <InputField label="Full name" value={fullName} onChangeText={setFullName} />
        <InputField
          label="Email"
          value={user?.email || ""}
          editable={false}
          style={{ opacity: 0.7 }}
        />
        <InputField
          label="New password (optional)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Leave blank to keep current"
        />
        <Text style={{ fontSize: 12, color: COLORS.subtext, marginTop: -8, marginBottom: 12 }}>
          {PASSWORD_HINT}
        </Text>
        <CustomButton title="Save changes" onPress={save} loading={loading} />
      </View>

      <View style={styles.guide}>
        <Text style={styles.guideTitle}>Guidelines</Text>
        <Text style={styles.guideText}>• Book only approved, certified labs.</Text>
        <Text style={styles.guideText}>• Track sample status from Requested → Completed.</Text>
        <Text style={styles.guideText}>• Cancel only while status is Requested or Confirmed.</Text>
        <Text style={styles.guideText}>• Leave a review after your report is ready.</Text>
      </View>

      <CustomButton
        title="My test results"
        variant="secondary"
        onPress={() => navigation.navigate("MyResults")}
        style={{ width: "100%" }}
      />
      <CustomButton title="Logout" variant="danger" outline onPress={logout} style={{ width: "100%" }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'transparent' },
  container: { padding: 20, paddingBottom: 40, alignItems: "center" },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  avatarText: { color: COLORS.white, fontSize: 32, fontWeight: "800" },
  role: {
    marginTop: 10,
    marginBottom: 18,
    color: COLORS.mint,
    fontWeight: "700",
    letterSpacing: 1,
  },
  card: {
    width: "100%",
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  guide: {
    width: "100%",
    marginTop: 16,
    marginBottom: 12,
    backgroundColor: COLORS.mintSoft,
    borderRadius: 16,
    padding: 16,
  },
  guideTitle: { fontWeight: "800", color: COLORS.text, marginBottom: 8 },
  guideText: { color: COLORS.subtext, fontSize: 13, marginBottom: 4 },
});
