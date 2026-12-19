import React, { createContext, PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";

import { useI18n } from "../i18n";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";
import { SuccessCheck } from "./Motion";

type ToastTone = "success" | "error";
type ToastMessage = { id: number; message: string; tone: ToastTone };
type ToastContextValue = {
  toast: ToastMessage | null;
  showToast: (message: string, tone?: ToastTone) => void;
  hideToast: (id: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);
let nextToastId = 0;

export function ToastProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const showToast = useCallback((message: string, tone: ToastTone = "success") => {
    nextToastId += 1;
    setToast({ id: nextToastId, message, tone });
  }, []);
  const hideToast = useCallback((id: number) => {
    setToast((current) => current?.id === id ? null : current);
  }, []);

  return (
    <ToastContext.Provider value={{ toast, showToast, hideToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}

export function ToastHost() {
  const colors = useThemeColors();
  const { t } = useI18n();
  const { toast, hideToast } = useToast();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) {
      progress.setValue(0);
      return;
    }

    progress.setValue(0);
    Animated.spring(progress, {
      toValue: 1,
      damping: 18,
      stiffness: 190,
      useNativeDriver: false,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(progress, {
        toValue: 0,
        duration: 180,
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) hideToast(toast.id);
      });
    }, 3200);

    return () => clearTimeout(timer);
  }, [hideToast, progress, toast]);

  if (!toast) {
    return null;
  }

  const opacity = progress;
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] });
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] });
  const toneColor = toast.tone === "success" ? colors.lowRisk : colors.danger;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        accessibilityLiveRegion={toast.tone === "error" ? "assertive" : "polite"}
        style={[
          styles.host,
          styles.toast,
          {
            backgroundColor: colors.panel,
            borderColor: colors.line,
            opacity,
            transform: [{ translateY }, { scale }],
          },
        ]}
      >
        <View style={[styles.iconBadge, { backgroundColor: toneColor }]}>
          {toast.tone === "success" ? <SuccessCheck checked color={colors.panel} size={19} /> : <Text style={styles.errorMark}>!</Text>}
        </View>
        <Text accessibilityRole={toast.tone === "error" ? "alert" : "text"} style={[styles.message, { color: colors.heading }]}>
          {toast.message}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("close")}
          hitSlop={8}
          onPress={() => {
            Animated.timing(progress, { toValue: 0, duration: 180, useNativeDriver: false }).start(({ finished }) => {
              if (finished) hideToast(toast.id);
            });
          }}
          style={styles.closeButton}
        >
          <Text style={[styles.closeLabel, { color: colors.muted }]}>×</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    zIndex: 1000,
    alignSelf: "center",
    maxWidth: 520,
  },
  toast: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    shadowColor: "#102236",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  iconBadge: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  message: {
    flex: 1,
    fontSize: type.caption,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    lineHeight: 18,
  },
  errorMark: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
  },
  closeButton: {
    minWidth: 32,
    minHeight: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  closeLabel: {
    fontSize: 24,
    lineHeight: 28,
  },
});
