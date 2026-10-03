import React from "react";
import {
  Text,
  ActivityIndicator,
  StyleSheet,
  View,
  TouchableOpacity,
  Animated,
} from "react-native";
import { COLORS, RADIUS, SHADOW } from "../utils/constants";
import { FadeIn } from "./Motion";

export default function CustomButton({
  title,
  onPress,
  loading,
  variant = "primary",
  style,
  disabled,
  outline,
}) {
  const isDisabled = loading || disabled;
  const scale = React.useRef(new Animated.Value(1)).current;

  let bg = COLORS.primary;
  let textColor = COLORS.white;
  let borderColor = "transparent";

  if (variant === "danger") bg = COLORS.danger;
  else if (variant === "mint") bg = COLORS.mint;
  else if (variant === "success") bg = COLORS.success;
  else if (variant === "ghost") {
    bg = "transparent";
    textColor = COLORS.primary;
  } else if (variant === "secondary") {
    bg = COLORS.primarySoft;
    textColor = COLORS.primary;
  }

  if (outline) {
    bg = COLORS.white;
    textColor = variant === "danger" ? COLORS.danger : COLORS.primary;
    borderColor = textColor;
  }

  const pressIn = () => {
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
      friction: 6,
      tension: 160,
    }).start();
  };

  const pressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 5,
      tension: 140,
    }).start();
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.9}
      onPressIn={pressIn}
      onPressOut={pressOut}
      style={style}
    >
      <Animated.View
        style={[
          styles.btn,
          variant !== "ghost" && !outline ? SHADOW.soft : null,
          { backgroundColor: bg, borderColor, opacity: isDisabled ? 0.55 : 1, transform: [{ scale }] },
          outline && styles.outline,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={textColor} />
        ) : (
          <Text style={[styles.text, { color: textColor }]}>{title}</Text>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

export function StatCard({ label, value, color = COLORS.primary, delay = 0 }) {
  return (
    <FadeIn delay={delay} distance={10} style={{ flex: 1 }}>
      <View style={[styles.stat, SHADOW.soft]}>
        <View style={[styles.statDot, { backgroundColor: color + "22" }]}>
          <View style={[styles.statDotInner, { backgroundColor: color }]} />
        </View>
        <Text style={[styles.statValue, { color }]}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: RADIUS.md,
    alignItems: "center",
    marginVertical: 6,
    borderWidth: 1.5,
  },
  outline: { borderWidth: 1.5 },
  text: { fontWeight: "700", fontSize: 15, letterSpacing: 0.2 },
  stat: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    paddingHorizontal: 12,
    marginHorizontal: 4,
    alignItems: "flex-start",
  },
  statDot: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  statDotInner: { width: 10, height: 10, borderRadius: 5 },
  statValue: { fontSize: 22, fontWeight: "800" },
  statLabel: {
    fontSize: 11,
    color: COLORS.subtext,
    marginTop: 2,
    fontWeight: "600",
  },
});
