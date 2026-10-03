import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "../utils/constants";

/**
 * Shared bottom-tab options. Uses safe-area padding so the bar is not
 * hidden under Android gesture/nav bars (common on Xiaomi / MIUI).
 */
export function useTabScreenOptions(iconMap) {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 10);

  return ({ route }) => ({
    headerStyle: { backgroundColor: COLORS.card },
    headerTintColor: COLORS.text,
    headerTitleStyle: { fontWeight: "800" },
    tabBarActiveTintColor: COLORS.primary,
    tabBarInactiveTintColor: COLORS.subtext,
    tabBarStyle: {
      backgroundColor: COLORS.card,
      borderTopColor: COLORS.border,
      borderTopWidth: 1,
      height: 52 + bottomPad,
      paddingBottom: bottomPad,
      paddingTop: 6,
      elevation: 12,
      zIndex: 100,
    },
    tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
    tabBarHideOnKeyboard: true,
    headerShadowVisible: false,
    sceneStyle: { backgroundColor: COLORS.background },
    tabBarIcon: ({ focused, color }) => (
      <Ionicons
        name={iconMap[route.name] || "ellipse-outline"}
        size={22}
        color={color || (focused ? COLORS.primary : COLORS.subtext)}
      />
    ),
    lazy: true,
  });
}
