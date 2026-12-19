import React, { useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { KeyboardTypeOptions } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { useI18n } from "../i18n";
import { radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

type Props = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  allowPasswordToggle?: boolean;
  multiline?: boolean;
  autoCapitalize?: "none" | "sentences";
  keyboardType?: KeyboardTypeOptions;
  autoComplete?: "email" | "password" | "new-password" | "off";
};

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  allowPasswordToggle,
  multiline,
  autoCapitalize = "none",
  keyboardType,
  autoComplete,
}: Props) {
  const colors = useThemeColors();
  const { t } = useI18n();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const [clearing, setClearing] = useState(false);
  const clearProgress = useRef(new Animated.Value(value ? 1 : 0)).current;
  const shouldTogglePassword = secureTextEntry && allowPasswordToggle;
  const canClear = !secureTextEntry && !multiline;
  const resolvedSecureEntry = shouldTogglePassword ? !passwordVisible : secureTextEntry;

  useEffect(() => {
    if (value) {
      setClearing(false);
    }
    Animated.timing(clearProgress, {
      toValue: value && canClear ? 1 : 0,
      duration: 180,
      useNativeDriver: false,
    }).start();
  }, [canClear, clearProgress, value]);

  function clearValue() {
    if (clearing) {
      return;
    }
    setClearing(true);
    Animated.timing(clearProgress, { toValue: 0, duration: 160, useNativeDriver: false }).start(({ finished }) => {
      if (finished) {
        onChangeText("");
        setClearing(false);
      }
    });
  }

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <View
        style={[
          styles.inputShell,
          {
            borderColor: focused ? colors.accentStrong : colors.line,
            backgroundColor: colors.panelRaised,
          },
          multiline ? styles.multiline : null,
        ]}
      >
        <TextInput
          accessibilityLabel={label || placeholder}
          accessibilityHint={placeholder}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          secureTextEntry={resolvedSecureEntry}
          multiline={multiline}
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.input,
            {
              color: colors.heading,
            },
          ]}
        />
        {canClear ? (
          <Animated.View
            pointerEvents={value && !clearing ? "auto" : "none"}
            style={[
              styles.clearWrap,
              {
                opacity: clearProgress,
                width: clearProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 36] }),
              },
            ]}
            accessibilityElementsHidden={!value}
          >
            <Pressable
              onPress={clearValue}
              style={styles.iconButton}
              accessibilityRole="button"
              accessibilityLabel={`${t("clear_input")}: ${label}`}
            >
              <Text style={[styles.clearIcon, { color: colors.muted }]}>×</Text>
            </Pressable>
          </Animated.View>
        ) : null}
        {shouldTogglePassword ? (
          <Pressable
            onPress={() => setPasswordVisible((current) => !current)}
            style={styles.passwordToggle}
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? "Hide password" : "Show password"}
          >
            <PasswordVisibilityIcon visible={passwordVisible} color={colors.accentStrong} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function PasswordVisibilityIcon({ visible, color }: { visible: boolean; color: string }) {
  const progress = useRef(new Animated.Value(visible ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, { toValue: visible ? 1 : 0, duration: 160, useNativeDriver: false }).start();
  }, [progress, visible]);

  const eyeOpacity = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const eyeOffOpacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  return (
    <View style={styles.visibilityIcon}>
      <Animated.View style={[styles.swapIcon, { opacity: eyeOpacity }]}>
        <Svg width={21} height={21} viewBox="0 0 24 24">
          <Path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={1.8} fill="none" />
        </Svg>
      </Animated.View>
      <Animated.View style={[styles.swapIcon, { opacity: eyeOffOpacity }]}>
        <Svg width={21} height={21} viewBox="0 0 24 24">
          <Path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a15.6 15.6 0 0 1-3.1 3.9M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7c1 0 1.9-.2 2.8-.5" stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs
  },
  label: {
    fontSize: type.micro,
    fontWeight: "700",
    letterSpacing: 0.8,
    textTransform: "uppercase"
  },
  inputShell: {
    borderWidth: 1,
    borderRadius: radius.sm,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: spacing.xs,
    paddingRight: spacing.sm,
  },
  input: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: type.body
  },
  multiline: {
    minHeight: 100,
    alignItems: "flex-start"
  },
  passwordToggle: {
    width: 40,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  clearWrap: { height: 44, overflow: "hidden" },
  iconButton: { width: 36, height: 44, alignItems: "center", justifyContent: "center" },
  clearIcon: { fontSize: 23, lineHeight: 28, fontWeight: "500" },
  visibilityIcon: { width: 22, height: 22 },
  swapIcon: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
});
