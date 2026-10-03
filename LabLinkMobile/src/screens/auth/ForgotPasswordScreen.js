import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import InputField from "../../components/InputField";
import CustomButton from "../../components/CustomButton";
import { FadeIn } from "../../components/Motion";
import {
  COLORS,
  PASSWORD_HINT,
  RADIUS,
  SHADOW,
  isStrongPassword,
} from "../../utils/constants";

function notify(title, message) {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

export default function ForgotPasswordScreen({ navigation }) {
  const { forgotPasswordSendOtp, forgotPasswordVerifyOtp, forgotPasswordReset } = useAuth();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSendOtp = async () => {
    setError("");
    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    setLoading(true);
    try {
      await forgotPasswordSendOtp(email.trim().toLowerCase());
      setOtp("");
      setStep(2);
      notify("OTP Sent", "Check your email for the 6-digit verification code.");
    } catch (e) {
      setError(e.message || "Could not send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    if (!otp.trim() || otp.trim().length < 4) {
      setError("Enter the OTP code from your email.");
      return;
    }
    setLoading(true);
    try {
      await forgotPasswordVerifyOtp(email.trim().toLowerCase(), otp.trim());
      setStep(3);
      notify("Email verified", "Set a new password for your account.");
    } catch (e) {
      setError(e.message || "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setError("");
    if (!isStrongPassword(password)) {
      setError(PASSWORD_HINT);
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await forgotPasswordReset(email.trim().toLowerCase(), otp.trim(), password);
      const goLogin = () => navigation.reset({ index: 0, routes: [{ name: "Login" }] });
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.alert("Password updated\n\nSign in with your new password.");
        goLogin();
      } else {
        Alert.alert("Password updated", "Sign in with your new password.", [
          { text: "Go to Login", onPress: goLogin },
        ]);
      }
    } catch (e) {
      setError(e.message || "Could not reset password.");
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
        showsVerticalScrollIndicator={false}
      >
        <FadeIn>
          <Text style={styles.title}>Forgot Password</Text>
          <Text style={styles.subtitle}>
            {step === 1 && "Enter your account email to receive an OTP."}
            {step === 2 && "Verify the OTP sent to your email."}
            {step === 3 && "Create a new password after email verification."}
          </Text>
        </FadeIn>

        <FadeIn delay={100} distance={16}>
          <View style={[styles.card, SHADOW.soft]}>
            {error ? <Text style={styles.error}>{error}</Text> : null}

            {step === 1 ? (
              <>
                <InputField
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@gmail.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <CustomButton title="Send OTP" onPress={handleSendOtp} loading={loading} />
              </>
            ) : null}

            {step === 2 ? (
              <>
                <Text style={styles.hint}>
                  Code sent to <Text style={styles.email}>{email}</Text>. Check your inbox and enter it below.
                </Text>
                <InputField
                  label="OTP Code"
                  value={otp}
                  onChangeText={setOtp}
                  placeholder="6-digit code"
                  keyboardType="number-pad"
                  maxLength={6}
                />
                <CustomButton title="Verify Email" onPress={handleVerify} loading={loading} />
                <CustomButton
                  title="Resend OTP"
                  onPress={handleSendOtp}
                  variant="secondary"
                  loading={loading}
                />
                <CustomButton title="Back" onPress={() => setStep(1)} variant="ghost" />
              </>
            ) : null}

            {step === 3 ? (
              <>
                <Text style={styles.hint}>Email verified. Set your new password.</Text>
                <InputField
                  label="New Password"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="e.g. LabLink1!"
                  secureTextEntry
                />
                <Text style={styles.rule}>{PASSWORD_HINT}</Text>
                <InputField
                  label="Confirm Password"
                  value={confirm}
                  onChangeText={setConfirm}
                  placeholder="Repeat new password"
                  secureTextEntry
                />
                <CustomButton title="Reset Password" onPress={handleReset} loading={loading} />
                <CustomButton title="Back" onPress={() => setStep(2)} variant="ghost" />
              </>
            ) : null}

            <CustomButton
              title="Back to Sign In"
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
    backgroundColor: "transparent",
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
    borderRadius: RADIUS.xl,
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
  hint: { fontSize: 13, color: COLORS.subtext, marginBottom: 12 },
  email: { fontWeight: "700", color: COLORS.primary },
  rule: {
    fontSize: 12,
    color: COLORS.subtext,
    marginTop: -8,
    marginBottom: 12,
  },
});
