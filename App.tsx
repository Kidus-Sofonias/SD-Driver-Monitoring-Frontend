import React from "react";
import { SafeAreaView, StatusBar, StyleSheet, View } from "react-native";

import { ToastHost, ToastProvider } from "./src/components/Toast";
import { SafeDrivingApp } from "./src/screens/SafeDrivingApp";
import { AppProvider } from "./src/state/AppContext";
import { useThemeColors } from "./src/theme/useTheme";

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <ThemedApp />
      </ToastProvider>
    </AppProvider>
  );
}

function ThemedApp() {
  const colors = useThemeColors();

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.canvas }]}>
      <StatusBar barStyle={colors.canvas === "#04101B" ? "light-content" : "dark-content"} backgroundColor={colors.canvas} />
      <View style={styles.content}>
        <SafeDrivingApp />
        <ToastHost />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
