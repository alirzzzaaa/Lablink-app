import React from "react";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "../context/AuthContext";
import { ROLES, COLORS } from "../utils/constants";
import AuthNavigator from "./AuthNavigator";
import StudentNavigator from "./StudentNavigator";
import LabNavigator from "./LabNavigator";
import AdminNavigator from "./AdminNavigator";

export default function AppNavigator() {
  const { user, loading } = useAuth();
  const role = String(user?.role || "").trim().toUpperCase();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!user) return <AuthNavigator />;
  if (role === ROLES.STUDENT) return <StudentNavigator />;
  if (role === ROLES.LAB) return <LabNavigator />;
  if (role === ROLES.ADMIN) return <AdminNavigator />;

  return <AuthNavigator />;
}
