import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import InputField from "../../components/InputField";
import CustomButton from "../../components/CustomButton";
import { FadeIn } from "../../components/Motion";
import {
  ALLOWED_EMAIL_HINT,
  COLORS,
  PASSWORD_HINT,
  ROLES,
  isAllowedEmailDomain,
  isStrongPassword,
} from "../../utils/constants";

const ROLE_OPTIONS = [
  { label: "Student", value: ROLES.STUDENT },
  { label: "Lab Owner", value: ROLES.LAB },
];

function notify(title, message) {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

export default function RegisterScreen({ navigation }) {
  const { sendOtp, verifyOtp } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: ROLES.STUDENT,
    otp: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (val) => setForm((f) => ({ ...f, [key]: val }));

  const handleSendOtp = async () => {
    setError("");
    const { full_name, email, password, role } = form;
    if (!full_name.trim() || !email.trim() || !password.trim()) {
      setError("All fields are required.");
      return;
    }
    if (!isAllowedEmailDomain(email)) {
      setError(ALLOWED_EMAIL_HINT);
      return;
    }
    if (!isStrongPassword(password)) {
      setError(PASSWORD_HINT);
      return;
    }
    setLoading(true);
    try {
      await sendOtp(full_name.trim(), email.trim().toLowerCase(), password, role);
      setForm((f) => ({ ...f, otp: "" }));
      setStep(2);
      notify("OTP Sent", "Check your email for the 6-digit verification code.");
    } catch (e) {
      setError(e.message || "Could not send OTP. Is the backend reachable?");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    if (!form.otp.trim() || form.otp.trim().length < 4) {
      setError("Enter the OTP code.");
      return;
    }
    setLoading(true);
    try {
      await verifyOtp(form.email.trim().toLowerCase(), form.otp.trim());
      const title = "Authorized successfully";
      const message =
        "Your account is verified. Please sign in with your email and password to continue.";
      const goLogin = () => navigation.reset({ index: 0, routes: [{ name: "Login" }] });
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.alert(`${title}\n\n${message}`);
        goLogin();
      } else {
        Alert.alert(title, message, [{ text: "Go to Login", onPress: goLogin }], {
          cancelable: false,
        });
      }
    } catch (e) {
      setError(e.message);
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
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <FadeIn>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            {step === 1 ? "Join LabLink Pakistan" : "Enter verification code"}
          </Text>
        </FadeIn>

        <FadeIn delay={100} distance={16}>
          <View style={styles.card}>
            {error ? <Text style={styles.error}>{error}</Text> : null}

            {step === 1 ? (
              <>
                <InputField
                  label="Full Name"
                  value={form.full_name}
                  onChangeText={set("full_name")}
                  placeholder="Your full name"
                />
                <InputField
                  label="Email"
                  value={form.email}
                  onChangeText={set("email")}
                  placeholder="you@gmail.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Text style={styles.emailHint}>{ALLOWED_EMAIL_HINT}</Text>
                <InputField
                  label="Password"
                  value={form.password}
                  onChangeText={set("password")}
                  placeholder="e.g. LabLink1!"
                  secureTextEntry
                />
                <Text style={styles.emailHint}>{PASSWORD_HINT}</Text>

                <Text style={styles.roleLabel}>Register as</Text>
                <View style={styles.roleRow}>
                  {ROLE_OPTIONS.map((opt) => (
                    <TouchableOpacity
                      key={opt.value}
                      style={[styles.roleBtn, form.role === opt.value && styles.roleBtnActive]}
                      onPress={() => set("role")(opt.value)}
                    >
                      <Text
                        style={[
                          styles.roleBtnText,
                          form.role === opt.value && styles.roleBtnTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <CustomButton title="Send OTP" onPress={handleSendOtp} loading={loading} />
              </>
            ) : (
              <>
                <Text style={styles.otpHint}>
                  Code sent to{" "}
                  <Text style={{ fontWeight: "700", color: COLORS.primary }}>{form.email}</Text>
                  . Open your email inbox and enter the 6-digit code below.
                </Text>
                <InputField
                  label="OTP Code"
                  value={form.otp}
                  onChangeText={set("otp")}
                  placeholder="6-digit code"
                  keyboardType="number-pad"
                  maxLength={6}
                />
                <CustomButton title="Verify OTP" onPress={handleVerify} loading={loading} />
                <CustomButton
                  title="Resend OTP"
                  onPress={handleSendOtp}
                  variant="secondary"
                  loading={loading}
                />
                <CustomButton title="Back" onPress={() => setStep(1)} variant="ghost" />
              </>
            )}

            <CustomButton
              title="Already have an account? Sign In"
              onPress={() => navigation.navigate("Login")}
              variant="ghost"
            />
          </View>
        </FadeIn>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: 'transparent',
    padding: 24,
    justifyContent: "center",
  },
  title: { fontSize: 28, fontWeight: "800", color: COLORS.text, textAlign: "center" },
  subtitle: {
    fontSize: 14,
    color: COLORS.subtext,
    textAlign: "center",
    marginBottom: 20,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  error: {
    backgroundColor: COLORS.dangerSoft,
    color: COLORS.danger,
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 13,
  },
  roleLabel: { fontSize: 13, fontWeight: "600", color: COLORS.text, marginBottom: 8 },
  roleRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  roleBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: "center",
    backgroundColor: 'transparent',
  },
  roleBtnActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primarySoft },
  roleBtnText: { color: COLORS.subtext, fontWeight: "600" },
  roleBtnTextActive: { color: COLORS.primary },
  emailHint: {
    fontSize: 12,
    color: COLORS.subtext,
    marginTop: -8,
    marginBottom: 12,
  },
  otpHint: { fontSize: 13, color: COLORS.subtext, marginBottom: 12 },
});
