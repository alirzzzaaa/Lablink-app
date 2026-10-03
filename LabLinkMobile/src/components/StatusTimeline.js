import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated, Easing } from "react-native";
import { BOOKING_STEPS, COLORS, RADIUS, STATUS_COLORS, statusLabel } from "../utils/constants";
import { FadeIn, Pulse } from "./Motion";

function TimelineDot({ done, active }) {
  const scale = useRef(new Animated.Value(active ? 0.85 : 1)).current;

  useEffect(() => {
    if (!active) {
      scale.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.22,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1.05,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, scale]);

  return (
    <Animated.View
      style={[
        styles.dot,
        done && { backgroundColor: COLORS.mint },
        active && {
          backgroundColor: COLORS.primary,
          borderWidth: 3,
          borderColor: COLORS.primarySoft,
        },
        { transform: [{ scale }] },
      ]}
    />
  );
}

export default function StatusTimeline({ status }) {
  if (status === "CANCELLED") {
    return (
      <FadeIn>
        <View style={styles.cancelledBox}>
          <Text style={styles.cancelledText}>Booking Cancelled</Text>
        </View>
      </FadeIn>
    );
  }

  const currentIndex = BOOKING_STEPS.indexOf(status);

  return (
    <View style={styles.wrap}>
      {BOOKING_STEPS.map((step, index) => {
        const done = currentIndex >= index;
        const active = currentIndex === index;
        return (
          <FadeIn key={step} delay={index * 55} distance={8}>
            <View style={styles.row}>
              <View style={styles.rail}>
                <TimelineDot done={done} active={active} />
                {index < BOOKING_STEPS.length - 1 ? (
                  <View
                    style={[
                      styles.line,
                      done && currentIndex > index && { backgroundColor: COLORS.mint },
                    ]}
                  />
                ) : null}
              </View>
              <View style={styles.labelWrap}>
                <Text
                  style={[
                    styles.label,
                    done && styles.labelDone,
                    active && styles.labelActive,
                  ]}
                >
                  {statusLabel(step)}
                </Text>
              </View>
            </View>
          </FadeIn>
        );
      })}
    </View>
  );
}

export function StatusChip({ status }) {
  const color = STATUS_COLORS[status] || COLORS.subtext;
  const live = ["OUT_FOR_DELIVERY", "IN_TRANSIT", "SAMPLE_COLLECTED"].includes(status);

  const chip = (
    <View style={[styles.chip, { backgroundColor: color + "18", borderColor: color + "44" }]}>
      <View style={[styles.chipDot, { backgroundColor: color }]} />
      <Text style={[styles.chipText, { color }]}>{statusLabel(status)}</Text>
    </View>
  );

  return live ? <Pulse>{chip}</Pulse> : chip;
}

const styles = StyleSheet.create({
  wrap: { marginTop: 4 },
  row: { flexDirection: "row", minHeight: 38 },
  rail: { width: 22, alignItems: "center" },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.border,
    marginTop: 2,
  },
  line: {
    flex: 1,
    width: 2,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  labelWrap: { flex: 1, paddingLeft: 10, paddingBottom: 12 },
  label: { fontSize: 13, color: COLORS.subtext, fontWeight: "500" },
  labelDone: { color: COLORS.text },
  labelActive: { color: COLORS.primary, fontWeight: "800" },
  cancelledBox: {
    backgroundColor: COLORS.dangerSoft,
    padding: 14,
    borderRadius: RADIUS.md,
    marginTop: 8,
  },
  cancelledText: { color: COLORS.danger, fontWeight: "700", textAlign: "center" },
  chip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  chipDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  chipText: { fontSize: 11, fontWeight: "700" },
});
