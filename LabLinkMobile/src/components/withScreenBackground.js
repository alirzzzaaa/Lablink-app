import React from "react";
import ScreenBackground from "./ScreenBackground";

/** Wrap any screen so each page has its own wallpaper (no tab stacking). */
export function withScreenBackground(Screen) {
  function Wrapped(props) {
    return (
      <ScreenBackground>
        <Screen {...props} />
      </ScreenBackground>
    );
  }
  Wrapped.displayName = `WithBg(${Screen.displayName || Screen.name || "Screen"})`;
  return Wrapped;
}

export default withScreenBackground;
