import React, { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, Platform, UIManager } from "react-native";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/**
 * Fade + slight upward slide on mount.
 */
export function FadeIn({
  children,
  delay = 0,
  duration = 420,
  distance = 14,
  style,
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(distance)).current;

  useEffect(() => {
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [delay, duration, distance, opacity, translateY]);

  return (
    <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}

/**
 * Stagger children with increasing delay.
 */
export function Stagger({ children, baseDelay = 40, step = 70, style }) {
  const items = React.Children.toArray(children);
  return (
    <Animated.View style={style}>
      {items.map((child, index) => (
        <FadeIn key={index} delay={baseDelay + index * step}>
          {child}
        </FadeIn>
      ))}
    </Animated.View>
  );
}

/**
 * Soft scale press feedback for tappable surfaces.
 */
export function PressScale({
  children,
  onPress,
  disabled,
  style,
  scaleTo = 0.97,
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () => {
    Animated.spring(scale, {
      toValue: scaleTo,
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
    <Pressable
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      disabled={disabled}
      style={style}
    >
      <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
    </Pressable>
  );
}

/**
 * Gentle pulse (for badges / live status).
 */
export function Pulse({ children, style }) {
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.045,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [scale]);

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>{children}</Animated.View>
  );
}

/**
 * Fade when value/content appears (e.g. empty → list).
 */
export function FadeSwap({ children, triggerKey, style }) {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    opacity.setValue(0);
    Animated.timing(opacity, {
      toValue: 1,
      duration: 280,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [triggerKey, opacity]);

  return <Animated.View style={[{ opacity }, style]}>{children}</Animated.View>;
}
