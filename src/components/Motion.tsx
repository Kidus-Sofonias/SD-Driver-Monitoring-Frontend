import React, { PropsWithChildren, useEffect, useRef } from "react";
import { Animated, Easing, StyleProp, TextStyle, ViewStyle } from "react-native";

type RevealProps = PropsWithChildren<{
  delay?: number;
  distance?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}>;

type FloatingOrbProps = {
  children?: React.ReactNode;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  xRange?: [number, number];
  yRange?: [number, number];
  scaleRange?: [number, number];
};

type ShimmerTextProps = PropsWithChildren<{
  color: string;
  duration?: number;
  style?: StyleProp<TextStyle>;
}>;

type SuccessCheckProps = {
  checked: boolean;
  color: string;
  size?: number;
};

export function ShimmerText({ children, color, duration = 1500, style }: ShimmerTextProps) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, { toValue: 1, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        Animated.timing(progress, { toValue: 0, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [duration, progress]);

  const glow = progress.interpolate({ inputRange: [0, 1], outputRange: [0, 7] });
  return (
    <Animated.Text
      style={[
        style,
        {
          textShadowColor: color,
          textShadowOffset: { width: 0, height: 0 },
          textShadowRadius: glow,
        },
      ]}
    >
      {children}
    </Animated.Text>
  );
}

export function SuccessCheck({ checked, color, size = 18 }: SuccessCheckProps) {
  const scale = useRef(new Animated.Value(checked ? 1 : 0)).current;

  useEffect(() => {
    if (checked) {
      Animated.spring(scale, { toValue: 1, damping: 11, stiffness: 240, useNativeDriver: false }).start();
    } else {
      Animated.timing(scale, { toValue: 0, duration: 100, useNativeDriver: false }).start();
    }
  }, [checked, scale]);

  return (
    <Animated.Text
      style={{
        color,
        fontSize: size,
        lineHeight: size + 4,
        fontWeight: "900",
        opacity: scale,
        transform: [{ scale }],
      }}
    >
      {checked ? "✓" : ""}
    </Animated.Text>
  );
}

export function Reveal({
  children,
  delay = 0,
  distance = 18,
  duration = 520,
  style,
}: RevealProps) {
  const entry = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    entry.setValue(0);
    Animated.timing(entry, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.poly(4)),
      useNativeDriver: false,
    }).start();
  }, [delay, distance, duration, entry]);

  const opacity = entry.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const translateY = entry.interpolate({
    inputRange: [0, 1],
    outputRange: [distance, 0],
  });

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

export function FloatingOrb({
  children,
  duration = 8200,
  style,
  xRange = [-8, 8],
  yRange = [-10, 12],
  scaleRange = [0.97, 1.05],
}: FloatingOrbProps) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: false,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [duration, progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: xRange,
  });
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: yRange,
  });
  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: scaleRange,
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.32, 0.74, 0.42],
  });

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateX }, { translateY }, { scale }] }]}>
      {children}
    </Animated.View>
  );
}
