import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import InputField from "../../components/InputField";
import CustomButton from "../../components/CustomButton";
import { FadeIn } from "../../components/Motion";
import { COLORS, RADIUS, SHADOW, getApiBaseUrl } from "../../utils/constants";

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [serverInfo, setServerInfo] = useState("");
  const apiBase = getApiBaseUrl();

  const handleLogin = async () => {
    setError("");
    if (!email.trim() || !password.trim()) {
      setError("Email and password are required.");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const testServer = async () => {
    setServerInfo("Testing…");
    setError("");
    try {
      const res = await fetch(`${apiBase}/docs`, { method: "GET" });
      if (res.ok) {
        setServerInfo(`Connected OK → ${apiBase}`);
      } else {
        setServerInfo(`Server responded ${res.status} → ${apiBase}`);
      }
    } catch (_) {
      setError(
        `Cannot reach ${apiBase}. Same Wi‑Fi? Backend --host 0.0.0.0? Firewall port 8000?`
      );
      setServerInfo(`Failed → ${apiBase}`);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <FadeIn>
          <View style={styles.hero}>
            <View style={[styles.logoMark, SHADOW.medium]}>
              <Text style={styles.logoLetter}>L</Text>
            </View>
            <Text style={styles.title}>LabLink</Text>
            <Text style={styles.subtitle}>Pakistan Bio-Research Network</Text>
            <Text style={styles.tagline}>Connect. Test. Track.</Text>
          </View>
        </FadeIn>

        <FadeIn delay={120} distance={18}>
          <View style={[styles.card, SHADOW.soft]}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSub}>Sign in to your LabLink account</Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}
            {serverInfo ? <Text style={styles.serverInfo}>{serverInfo}</Text> : null}

            <InputField
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@university.edu.pk"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <InputField
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry
            />

            <CustomButton title="Sign In" onPress={handleLogin} loading={loading} />
            <CustomButton
              title="Forgot password?"
              onPress={() => navigation.navigate("ForgotPassword")}
              variant="ghost"
            />
            <CustomButton
              title="Test backend connection"
              onPress={testServer}
              variant="secondary"
            />
            <CustomButton
              title="Create an account"
              onPress={() => navigation.navigate("Register")}
              variant="ghost"
            />
            {Platform.OS !== "web" ? (
              <Text style={styles.apiHint}>API: {apiBase}</Text>
            ) : null}
          </View>
        </FadeIn>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "transparent",
    padding: 24,
    justifyContent: "center",
  },
  hero: { alignItems: "center", marginBottom: 28 },
  logoMark: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  logoLetter: { color: COLORS.white, fontSize: 34, fontWeight: "800" },
  title: { fontSize: 36, fontWeight: "800", color: COLORS.text, letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: COLORS.mint, marginTop: 4, fontWeight: "700" },
  tagline: { fontSize: 13, color: COLORS.subtext, marginTop: 8 },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { fontSize: 22, fontWeight: "800", color: COLORS.text },
  cardSub: { fontSize: 13, color: COLORS.subtext, marginBottom: 18, marginTop: 4 },
  error: {
    backgroundColor: COLORS.dangerSoft,
    color: COLORS.danger,
    padding: 12,
    borderRadius: RADIUS.sm,
    marginBottom: 12,
    fontSize: 13,
    fontWeight: "600",
  },
  serverInfo: {
    backgroundColor: COLORS.mintSoft,
    color: COLORS.mint,
    padding: 10,
    borderRadius: RADIUS.sm,
    marginBottom: 12,
    fontSize: 12,
    fontWeight: "700",
  },
  apiHint: {
    marginTop: 8,
    fontSize: 11,
    color: COLORS.subtext,
    textAlign: "center",
  },
});
