import React, { useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Animated } from "react-native";
import { COLORS, RADIUS, SHADOW } from "../utils/constants";
import { FadeIn, Pulse } from "./Motion";

function PressableCard({ children, onPress, style }) {
  const scale = useRef(new Animated.Value(1)).current;
  if (!onPress) {
    return <View style={style}>{children}</View>;
  }
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.92}
      onPressIn={() =>
        Animated.spring(scale, { toValue: 0.98, useNativeDriver: true, friction: 6, tension: 160 }).start()
      }
      onPressOut={() =>
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5, tension: 140 }).start()
      }
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </TouchableOpacity>
  );
}

export function SurfaceCard({ children, style, onPress }) {
  return (
    <PressableCard onPress={onPress} style={[styles.card, SHADOW.soft, style]}>
      {children}
    </PressableCard>
  );
}

export function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <FadeIn delay={80}>
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {actionLabel && onAction ? (
          <TouchableOpacity onPress={onAction} hitSlop={8}>
            <Text style={styles.link}>{actionLabel}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </FadeIn>
  );
}

export function PageHeader({ title, subtitle, badge }) {
  return (
    <FadeIn>
      <View style={styles.pageHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.pageTitle}>{title}</Text>
          {subtitle ? <Text style={styles.pageSub}>{subtitle}</Text> : null}
        </View>
        {badge ? (
          <Pulse>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          </Pulse>
        ) : null}
      </View>
    </FadeIn>
  );
}

export function ActionTile({ title, subtitle, color = COLORS.primary, onPress, style }) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={style}
      onPressIn={() =>
        Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, friction: 6, tension: 160 }).start()
      }
      onPressOut={() =>
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5, tension: 140 }).start()
      }
    >
      <Animated.View style={[styles.tile, SHADOW.medium, { backgroundColor: color, transform: [{ scale }] }]}>
        <Text style={styles.tileTitle}>{title}</Text>
        {subtitle ? <Text style={styles.tileSub}>{subtitle}</Text> : null}
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: COLORS.text },
  link: { color: COLORS.primary, fontWeight: "700", fontSize: 13 },
  pageHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  pageTitle: { fontSize: 28, fontWeight: "800", color: COLORS.text, letterSpacing: -0.3 },
  pageSub: { fontSize: 14, color: COLORS.subtext, marginTop: 6, lineHeight: 20 },
  badge: {
    backgroundColor: COLORS.mintSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    marginLeft: 10,
  },
  badgeText: { color: COLORS.mint, fontWeight: "800", fontSize: 11 },
  tile: {
    borderRadius: RADIUS.lg,
    padding: 18,
    marginBottom: 10,
  },
  tileTitle: { color: COLORS.white, fontWeight: "800", fontSize: 16 },
  tileSub: { color: "rgba(255,255,255,0.88)", marginTop: 4, fontSize: 13 },
});
