import React, { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { Card } from "../components/Card";
import { FeedbackModal } from "../components/FeedbackModal";
import { useToast } from "../components/Toast";
import { PrimaryButton } from "../components/PrimaryButton";
import { TextField } from "../components/TextField";
import { useI18n } from "../i18n";
import { useApp } from "../state/AppContext";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

type AuthMode = "login" | "register";

export function AuthScreen() {
  const colors = useThemeColors();
  const { languageMode, t } = useI18n();
  const { showToast } = useToast();
  const { width } = useWindowDimensions();
  const { apiBaseUrl, busy, healthLabel, registerAndSignIn, setApiUrl, setLanguageMode, setThemeMode, signIn, themeMode } = useApp();
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [urlSaved, setUrlSaved] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");
  const isWide = width >= 920;

  async function handleSaveUrl() {
    await setApiUrl(urlInput.trim());
    setUrlSaved(true);
    showToast(t("connection_saved"));
    setTimeout(() => setUrlSaved(false), 1800);
  }

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setFormError("");
  }

  async function submit() {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setFormError(t("email_invalid"));
      return;
    }
    if (!password) {
      setFormError(t("password_required"));
      return;
    }
    if (mode === "register") {
      if (password.length < 8 || password.length > 72) {
        setFormError(t("password_length_help"));
        return;
      }
      if (password !== confirmPassword) {
        setFormError(t("password_mismatch"));
        return;
      }
    }
    setFormError("");
    try {
      if (mode === "login") await signIn(cleanEmail, password);
      else await registerAndSignIn(cleanEmail, password);
    } catch {
      // The shared app shell keeps the backend message visible for recovery.
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>
        <View style={[styles.layout, isWide ? styles.layoutWide : null]}>
          <View style={[styles.brandPanel, isWide ? styles.brandPanelWide : null, { backgroundColor: colors.darkSurfaceDeep }]}>
            <View style={styles.wordmarkRow}><Image source={require("../../assets/icon.png")} style={styles.mark} accessibilityLabel="Drive Pulse logo" /><Text style={styles.wordmark}>DRIVE PULSE</Text></View>
            <Text style={styles.brandEyebrow}>{t("safe_driving").toUpperCase()} / {t("admin_ops").toUpperCase()}</Text>
            <Text style={styles.brandTitle}>Make every trip{"\n"}<Text style={{ color: colors.accentStrong }}>count.</Text></Text>
            <Text style={styles.brandBody}>{t("auth_intro")}</Text>
            <View style={styles.audienceList}>
              <View style={styles.audienceRow}><Text style={[styles.audienceNumber, { color: colors.accentStrong }]}>01</Text><View><Text style={styles.audienceTitle}>{t("driver_account").toUpperCase()}</Text><Text style={styles.audienceCopy}>{t("trip_history")}</Text></View></View>
              <View style={styles.audienceRow}><Text style={[styles.audienceNumber, { color: colors.accentStrong }]}>02</Text><View><Text style={styles.audienceTitle}>{t("admin_ops").toUpperCase()}</Text><Text style={styles.audienceCopy}>{t("admin_dashboard_intro")}</Text></View></View>
            </View>
            <View style={styles.brandFoot}><Text style={styles.brandFootText}>BUILT FOR REAL ROADS</Text><Text style={styles.brandFootText}>EN / AM / OM</Text></View>
          </View>

          <View style={[styles.formColumn, isWide ? styles.formColumnWide : null]}>
            <View style={styles.formIntro}>
              <Text style={[styles.kicker, { color: colors.accentStrong }]}>{mode === "login" ? t("workspace") : t("register")}</Text>
              <Text style={[styles.title, { color: colors.heading }]}>{mode === "login" ? t("sign_in_start") : t("create_driver_account")}</Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>
                {mode === "login" ? t("auth_intro") : t("driver_signup_help")}
              </Text>
            </View>

            <Card style={styles.authCard}>
              <View style={[styles.modeSwitch, { backgroundColor: colors.panelRaised }]} accessibilityRole="tablist">
                <ModeTab label={t("login")} active={mode === "login"} onPress={() => switchMode("login")} />
                <ModeTab label={t("register")} active={mode === "register"} onPress={() => switchMode("register")} />
              </View>
              <TextField label={t("email")} value={email} onChangeText={(value) => { setEmail(value); setFormError(""); }} placeholder={t("driver_email_placeholder")} keyboardType="email-address" autoComplete="email" />
              <TextField label={t("password")} value={password} onChangeText={(value) => { setPassword(value); setFormError(""); }} placeholder={mode === "register" ? t("password_placeholder") : t("password")} secureTextEntry allowPasswordToggle autoComplete={mode === "register" ? "new-password" : "password"} />
              {mode === "register" ? <>
                <TextField label={t("confirm_password")} value={confirmPassword} onChangeText={(value) => { setConfirmPassword(value); setFormError(""); }} placeholder={t("confirm_password")} secureTextEntry allowPasswordToggle autoComplete="new-password" />
                <Text style={[styles.passwordHelp, { color: colors.muted }]}>{t("password_length_help")}</Text>
              </> : null}
              <PrimaryButton label={mode === "login" ? t("login_to_app") : t("register_continue")} onPress={() => void submit()} loading={busy} />
              <Text style={[styles.nextStep, { color: colors.muted }]}>{mode === "register" ? t("driver_first_trip_next") : t("admin_access_help")}</Text>
            </Card>

            <Card style={styles.preferencesCard}>
              <Text style={[styles.preferencesTitle, { color: colors.heading }]}>{t("workspace")}</Text>
              <Text style={[styles.preferenceLabel, { color: colors.muted }]}>{t("language")}</Text>
              <View style={styles.choiceRow}>
                <Choice label="English" selected={languageMode === "en"} onPress={() => setLanguageMode("en")} />
                <Choice label="አማርኛ" selected={languageMode === "am"} onPress={() => setLanguageMode("am")} />
                <Choice label="Afaan Oromoo" selected={languageMode === "om"} onPress={() => setLanguageMode("om")} />
              </View>
              <Text style={[styles.preferenceLabel, { color: colors.muted }]}>{t("theme")}</Text>
              <View style={styles.choiceRow}>
                <Choice label={t("light")} selected={themeMode === "light"} onPress={() => setThemeMode("light")} />
                <Choice label={t("dark")} selected={themeMode === "dark"} onPress={() => setThemeMode("dark")} />
              </View>
            </Card>

            <Pressable onPress={() => setAdvancedOpen((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded: advancedOpen }} style={styles.advancedTrigger}>
              <Text style={[styles.advancedText, { color: colors.muted }]}>{advancedOpen ? "−" : "+"}  SERVER CONNECTION</Text>
            </Pressable>
            {advancedOpen ? <Card style={styles.preferencesCard}>
              <Text style={[styles.preferencesTitle, { color: colors.heading }]}>Advanced connection</Text>
              <TextField label="Backend URL" value={urlInput} onChangeText={setUrlInput} placeholder="https://your-backend.com/api/v1" autoComplete="off" />
              <PrimaryButton label={urlSaved ? "SAVED" : "SAVE CONNECTION"} onPress={() => void handleSaveUrl()} variant="secondary" />
              <Text style={[styles.passwordHelp, { color: colors.muted }]}>Connection status: {healthLabel}. Restart the app after changing this address.</Text>
            </Card> : null}
          </View>
        </View>
      </ScrollView>
      <FeedbackModal
        visible={Boolean(formError)}
        title={t("input_error_title")}
        message={formError}
        onDismiss={() => setFormError("")}
      />
    </KeyboardAvoidingView>
  );
}

function ModeTab({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={[styles.modeTab, active ? { backgroundColor: colors.darkSurfaceDeep } : null]}><Text style={[styles.modeTabText, { color: active ? colors.mist : colors.muted }]}>{label}</Text></Pressable>;
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const colors = useThemeColors();
  return <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={onPress} style={[styles.choice, { backgroundColor: selected ? colors.accent : colors.panel, borderColor: selected ? colors.accentStrong : colors.line }]}><Text style={[styles.choiceText, { color: selected ? colors.accentStrong : colors.text }]}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: spacing.md, paddingBottom: spacing.xxxl },
  layout: { width: "100%", maxWidth: 1120, alignSelf: "center", gap: spacing.lg },
  layoutWide: { flex: 1, flexDirection: "row", alignItems: "stretch", paddingVertical: spacing.lg },
  brandPanel: { borderRadius: radius.lg, padding: spacing.lg, overflow: "hidden", minHeight: 335, justifyContent: "center" },
  brandPanelWide: { flex: 1.08, padding: spacing.xxl, minHeight: 680 },
  wordmarkRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  mark: { width: 39, height: 39, borderRadius: 8 },
  wordmark: { color: "#F7F5EE", fontSize: 12, letterSpacing: 1.7, fontWeight: "900", fontFamily: fontFamily.heading },
  brandEyebrow: { color: "#B9B9AD", fontSize: 10, letterSpacing: 1.5, fontWeight: "800", marginTop: spacing.xl },
  brandTitle: { color: "#F7F5EE", fontSize: 44, lineHeight: 47, letterSpacing: -2.1, fontWeight: "900", fontFamily: fontFamily.display, marginTop: spacing.md },
  brandBody: { color: "#B9B9AD", fontSize: 15, lineHeight: 23, maxWidth: 480, marginTop: spacing.md },
  audienceList: { gap: spacing.md, marginTop: spacing.xl },
  audienceRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.13)" },
  audienceNumber: { fontSize: 11, fontWeight: "900", fontFamily: fontFamily.heading, marginTop: 1 },
  audienceTitle: { color: "#F7F5EE", fontSize: 11, fontWeight: "900", letterSpacing: 1.1 },
  audienceCopy: { color: "#B9B9AD", fontSize: 13, marginTop: 3 },
  brandFoot: { flexDirection: "row", justifyContent: "space-between", marginTop: "auto", paddingTop: spacing.xl },
  brandFootText: { color: "#8D8F85", fontSize: 9, letterSpacing: 1.2, fontWeight: "800" },
  formColumn: { gap: spacing.md },
  formColumnWide: { flex: 0.92, justifyContent: "center", maxWidth: 475 },
  formIntro: { paddingHorizontal: 3 },
  kicker: { fontSize: 10, letterSpacing: 1.4, fontWeight: "900", marginBottom: spacing.xs },
  title: { fontSize: 32, lineHeight: 37, letterSpacing: -1.2, fontWeight: "900", fontFamily: fontFamily.display },
  subtitle: { marginTop: spacing.xs, fontSize: 14, lineHeight: 21 },
  authCard: { padding: spacing.md, gap: spacing.md },
  modeSwitch: { flexDirection: "row", padding: 4, borderRadius: radius.sm, gap: 4 },
  modeTab: { flex: 1, minHeight: 43, justifyContent: "center", alignItems: "center", borderRadius: 7, paddingHorizontal: spacing.xs },
  modeTabText: { fontSize: 12, fontWeight: "900" },
  passwordHelp: { fontSize: 12, lineHeight: 18 },
  nextStep: { fontSize: 12, lineHeight: 18 },
  preferencesCard: { padding: spacing.md, gap: spacing.sm },
  preferencesTitle: { fontSize: 12, letterSpacing: 1.2, fontWeight: "900" },
  preferenceLabel: { marginTop: spacing.xs, fontSize: 9, letterSpacing: 1.1, fontWeight: "900" },
  choiceRow: { flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" },
  choice: { minHeight: 40, borderWidth: 1, borderRadius: 8, paddingHorizontal: spacing.sm, alignItems: "center", justifyContent: "center" },
  choiceText: { fontSize: 11, fontWeight: "800" },
  advancedTrigger: { alignSelf: "flex-start", minHeight: 42, justifyContent: "center", paddingHorizontal: spacing.sm },
  advancedText: { fontSize: 10, letterSpacing: 1.1, fontWeight: "900" },
});
