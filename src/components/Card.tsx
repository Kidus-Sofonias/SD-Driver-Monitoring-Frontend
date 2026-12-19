import React, { PropsWithChildren, useEffect, useRef } from "react";
import { Animated, Platform, Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";

import { radius, spacing } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

type Props = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  delay?: number;
  interactive?: boolean;
}>;

export function Card({ children, style, delay = 0, interactive = false }: Props) {
  const colors = useThemeColors();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(18)).current;
  const scale = useRef(new Animated.Value(0.975)).current;
  const interaction = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 360,
        delay,
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        delay,
        friction: 9,
        tension: 70,
        useNativeDriver: false,
      }),
      Animated.spring(scale, {
        toValue: 1,
        delay,
        friction: 8,
        tension: 74,
        useNativeDriver: false,
      }),
    ]).start();
  }, [delay, opacity, scale, translateY]);

  const rotateX = interaction.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-1deg"] });
  const rotateY = interaction.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "1.5deg"] });
  const stackOpacity = interaction.interpolate({ inputRange: [0, 1], outputRange: [0, 0.8] });
  const stackOffset = interaction.interpolate({ inputRange: [0, 1], outputRange: [2, 8] });
  const card = (
    <Animated.View
      style={[
        styles.card,
        dynamicStyles(colors).card,
        style,
        {
          opacity,
          transform: [
            { perspective: 900 },
            { translateY },
            { rotateX },
            { rotateY },
            { scale },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );

  if (!interactive) {
    return card;
  }

  function animateInteraction(active: boolean) {
    Animated.spring(interaction, {
      toValue: active ? 1 : 0,
      damping: 16,
      stiffness: 190,
      useNativeDriver: false,
    }).start();
  }

  return (
    <Pressable
      accessible={false}
      onHoverIn={() => animateInteraction(true)}
      onHoverOut={() => animateInteraction(false)}
      onPressIn={() => animateInteraction(true)}
      onPressOut={() => animateInteraction(false)}
      style={styles.interactiveStack}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.stackLayer,
          { backgroundColor: colors.panelRaised, borderColor: colors.line, opacity: stackOpacity, transform: [{ translateY: stackOffset }, { rotateZ: "2deg" }] },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.stackLayer,
          { backgroundColor: colors.panel, borderColor: colors.line, opacity: stackOpacity, transform: [{ translateY: stackOffset }, { rotateZ: "-1deg" }] },
        ]}
      />
      {card}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  interactiveStack: {
    position: "relative",
  },
  stackLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
});

function dynamicStyles(colors: ReturnType<typeof useThemeColors>) {
  return StyleSheet.create({
    card: {
      backgroundColor: colors.panel,
      borderColor: colors.line,
      borderWidth: 1,
      overflow: "hidden",
      ...(Platform.OS === "web"
        ? { boxShadow: colors.canvas === "#04101B" ? "0px 26px 64px rgba(0, 0, 0, 0.42)" : "0px 18px 44px rgba(8, 26, 43, 0.12)" }
        : {
            shadowColor: colors.canvas === "#04101B" ? "#000000" : "#102236",
            shadowOpacity: colors.canvas === "#04101B" ? 0.34 : 0.12,
            shadowRadius: 26,
            shadowOffset: { width: 0, height: 14 },
            elevation: 6,
          }),
    },
  });
}
