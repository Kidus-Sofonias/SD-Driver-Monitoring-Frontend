import React, { useEffect, useRef } from "react";
import { Animated, Modal, StyleSheet, Text, View } from "react-native";

import { PrimaryButton } from "./PrimaryButton";
import { useI18n } from "../i18n";
import { radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

type Props = {
  visible: boolean;
  title: string;
  message: string;
  tone?: "error" | "success";
  onDismiss: () => void;
};

export function FeedbackModal({ visible, title, message, tone = "error", onDismiss }: Props) {
  const colors = useThemeColors();
  const { t } = useI18n();
  const shake = useRef(new Animated.Value(0)).current;
  const messageCode = message.split(" — ")[0].trim();
  const displayMessage =
    tone === "error" && messageCode === "auth.invalid_credentials"
      ? t("invalid_credentials_error")
      : message;

  useEffect(() => {
    if (!visible || tone !== "error") {
      shake.setValue(0);
      return;
    }
    Animated.sequence([
      Animated.timing(shake, { toValue: 1, duration: 45, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -1, duration: 65, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0.6, duration: 55, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -0.4, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 45, useNativeDriver: true }),
    ]).start();
  }, [shake, tone, visible]);

  const translateX = shake.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [-9, 0, 9],
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.scrim}>
        <Animated.View
          style={[
            styles.dialog,
            { backgroundColor: colors.panel, borderColor: colors.line, transform: [{ translateX }] },
          ]}
        >
          <Text style={[styles.title, { color: tone === "error" ? colors.danger : colors.lowRisk }]}>
            {title}
          </Text>
          <Text
            accessibilityRole={tone === "error" ? "alert" : "text"}
            style={[styles.message, { color: colors.text }]}
          >
            {displayMessage}
          </Text>
          <PrimaryButton label={t("close")} onPress={onDismiss} variant="secondary" />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
    backgroundColor: "rgba(3,12,22,0.68)",
  },
  dialog: {
    width: "100%",
    maxWidth: 440,
    gap: spacing.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  title: {
    fontSize: type.section,
    fontWeight: "800",
  },
  message: {
    fontSize: type.body,
    lineHeight: 23,
  },
});
