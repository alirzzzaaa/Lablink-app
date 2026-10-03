import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";
import { COLORS } from "../utils/constants";
import { withScreenBackground } from "../components/withScreenBackground";

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
        animation: "fade_from_bottom",
        animationDuration: 320,
      }}
    >
      <Stack.Screen name="Login" component={withScreenBackground(LoginScreen)} />
      <Stack.Screen name="Register" component={withScreenBackground(RegisterScreen)} />
      <Stack.Screen
        name="ForgotPassword"
        component={withScreenBackground(ForgotPasswordScreen)}
      />
    </Stack.Navigator>
  );
}
