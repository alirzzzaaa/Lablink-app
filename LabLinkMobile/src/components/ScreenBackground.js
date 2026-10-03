import React from "react";
import { ImageBackground, StyleSheet } from "react-native";
import { COLORS } from "../utils/constants";

const bg = require("../../assets/medical-bg-light.png");

/** Page wallpaper — wrap each screen root so tabs do not stack/overlap. */
export default function ScreenBackground({ children, style }) {
  return (
    <ImageBackground
      source={bg}
      style={[styles.page, style]}
      imageStyle={styles.image}
      resizeMode="cover"
    >
      {children}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    width: "100%",
    alignSelf: "stretch",
    backgroundColor: COLORS.background,
  },
  image: {
    opacity: 0.35,
    width: "100%",
    height: "100%",
  },
});
