import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { useThemeColors } from "../theme/useTheme";
import { fontFamily, type } from "../theme/tokens";

type Props = {
  score: number | null;
  size?: number;
  caption?: string;
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function AnimatedScoreRing({ score, size = 160, caption }: Props) {
  const colors = useThemeColors();
  const progress = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.82)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const [displayScore, setDisplayScore] = useState(0);
  const resolvedScore = typeof score === "number" ? Math.max(0, Math.min(100, score)) : null;
  const ringColor =
    resolvedScore === null ? colors.accentStrong : resolvedScore >= 80 ? colors.lime : resolvedScore >= 55 ? colors.peach : colors.danger;
  const strokeWidth = Math.max(8, size * 0.065);
  const circleRadius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * circleRadius;

  useEffect(() => {
    progress.stopAnimation();
    progress.setValue(0);
    scaleAnim.setValue(0.82);
    glowAnim.setValue(0);

    if (resolvedScore === null) {
      setDisplayScore(0);
      return undefined;
    }

    const listener = progress.addListener(({ value }) => setDisplayScore(Math.round(value)));
    const animation = Animated.parallel([
      Animated.timing(progress, {
        toValue: resolvedScore,
        duration: 1350,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 360, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0.35, duration: 750, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      ]),
    ]);

    animation.start();
    return () => {
      animation.stop();
      progress.removeListener(listener);
    };
  }, [glowAnim, progress, resolvedScore, scaleAnim]);

  const strokeDashoffset = useMemo(
    () =>
      progress.interpolate({
        inputRange: [0, 100],
        outputRange: [circumference, 0],
        extrapolate: "clamp",
      }),
    [circumference, progress],
  );
  const glowScale = glowAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });

  return (
    <Animated.View
      accessibilityRole="image"
      accessibilityLabel={resolvedScore === null ? undefined : `${caption ? `${displayScore} ${caption}` : `Score ${displayScore}`}`}
      style={[
        styles.outer,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.panelRaised,
          borderColor: colors.line,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          {
            borderRadius: size / 2,
            borderColor: ringColor,
            opacity: glowAnim,
            transform: [{ scale: glowScale }],
          },
        ]}
      />
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={StyleSheet.absoluteFill}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={circleRadius}
          fill="none"
          stroke={colors.line}
          strokeWidth={strokeWidth}
          opacity={0.75}
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={circleRadius}
          fill="none"
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          rotation={-90}
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      <View style={styles.centerCopy}>
        <Text style={[styles.value, { color: colors.heading, fontSize: Math.round(size * 0.34), lineHeight: Math.round(size * 0.4) }]}>
          {resolvedScore === null ? "--" : displayScore}
        </Text>
        {caption ? <Text style={[styles.caption, { color: colors.muted }]}>{caption}</Text> : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    overflow: "visible",
  },
  glow: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
  },
  centerCopy: {
    alignItems: "center",
    justifyContent: "center",
  },
  value: {
    fontWeight: "900",
    fontFamily: fontFamily.display,
    letterSpacing: -1.8,
  },
  caption: {
    fontSize: type.micro,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
});
