import React, { useState } from "react";
import { StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";

import { Card } from "../components/Card";
import { FloatingOrb, Reveal } from "../components/Motion";
import { PrimaryButton } from "../components/PrimaryButton";
import { TextField } from "../components/TextField";
import { useI18n } from "../i18n";
import { useApp } from "../state/AppContext";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

export function AuthScreen() {
  const colors = useThemeColors();
  const { languageMode, t } = useI18n();
  const { width } = useWindowDimensions();
  const { apiBaseUrl, busy, healthLabel, registerAndSignIn, setApiUrl, setLanguageMode, setThemeMode, signIn, themeMode } = useApp();
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [urlSaved, setUrlSaved] = useState(false);

  async function handleSaveUrl() {
    await setApiUrl(urlInput);
    setUrlSaved(true);
    setTimeout(() => setUrlSaved(false), 2000);
  }
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const isWide = width >= 980;

  async function submit() {
    if (mode === "login") {
      await signIn(email.trim(), password);
      return;
    }
    await registerAndSignIn(email.trim(), password);
  }

  return (
    <View style={[styles.root, isWide ? styles.rootWide : null]}>
      <View style={[styles.hero, isWide ? styles.heroWide : null, { backgroundColor: colors.darkSurfaceDeep }]}>
        <FloatingOrb style={styles.heroOrbPrimary} duration={7600} xRange={[-6, 10]} yRange={[-12, 8]} />
        <FloatingOrb style={styles.heroOrbSecondary} duration={9800} xRange={[-10, 8]} yRange={[-6, 12]} />
        <Reveal delay={30}>
          <View style={[styles.heroBadge, { backgroundColor: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.12)" }]}>
            <Text style={styles.eyebrow}>{t("safe_driving")}</Text>
          </View>
        </Reveal>
        <Reveal delay={90}>
          <Text style={[styles.title, { color: colors.mist }]}>{t("sign_in_start")}</Text>
        </Reveal>
        <Reveal delay={150}>
          <Text style={[styles.subtitle, { color: "#D7E7F6" }]}>{t("auth_intro")}</Text>
        </Reveal>
        <View style={styles.heroStats}>
          <Reveal delay={210} style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Live trips</Text>
            <Text style={styles.heroStatValue}>Realtime</Text>
          </Reveal>
          <Reveal delay={280} style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Safety review</Text>
            <Text style={styles.heroStatValue}>Centralized</Text>
          </Reveal>
          <Reveal delay={350} style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Backend health</Text>
            <Text style={styles.heroStatValue}>{healthLabel}</Text>
          </Reveal>
        </View>
      </View>

      <View style={[styles.formColumn, isWide ? styles.formColumnWide : null]}>
        <Card delay={110}>
          <Text style={[styles.formEyebrow, { color: colors.muted }]}>Access</Text>
          <Text style={[styles.formTitle, { color: colors.heading }]}>Sign in to continue</Text>
          <View style={styles.modeRow}>
            <PrimaryButton
              label={t("login")}
              onPress={() => setMode("login")}
              variant={mode === "login" ? "primary" : "secondary"}
            />
            <PrimaryButton
              label={t("register")}
              onPress={() => setMode("register")}
              variant={mode === "register" ? "primary" : "secondary"}
            />
          </View>
          <TextField label={t("email")} value={email} onChangeText={setEmail} placeholder={t("driver_email_placeholder")} />
          <TextField
            label={t("password")}
            value={password}
            onChangeText={setPassword}
            placeholder={t("password_placeholder")}
            secureTextEntry
            allowPasswordToggle
          />
          <PrimaryButton
            label={mode === "login" ? t("login_to_app") : t("register_continue")}
            onPress={submit}
            loading={busy}
          />
        </Card>

        <Card delay={190}>
          <Text style={[styles.sectionTitle, { color: colors.heading }]}>Workspace</Text>
          <Text style={[styles.connectionMeta, { color: colors.muted }]}>Choose the display mode and language for this session.</Text>
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>{t("theme")}</Text>
          <View style={styles.modeRow}>
            <PrimaryButton label={t("light")} onPress={() => setThemeMode("light")} variant={themeMode === "light" ? "primary" : "secondary"} />
            <PrimaryButton label={t("dark")} onPress={() => setThemeMode("dark")} variant={themeMode === "dark" ? "primary" : "secondary"} />
          </View>
          <Text style={[styles.sectionLabel, { color: colors.muted }]}>{t("language")}</Text>
          <View style={styles.modeRow}>
            <PrimaryButton label={t("english")} onPress={() => setLanguageMode("en")} variant={languageMode === "en" ? "primary" : "secondary"} />
            <PrimaryButton label={t("amharic")} onPress={() => setLanguageMode("am")} variant={languageMode === "am" ? "primary" : "secondary"} />
            <PrimaryButton label={t("oromo")} onPress={() => setLanguageMode("om")} variant={languageMode === "om" ? "primary" : "secondary"} />
          </View>
        </Card>

        <Card delay={270}>
          <Text style={[styles.sectionTitle, { color: colors.heading }]}>{t("backend_status")}</Text>
          <Text style={[styles.connectionMeta, { color: colors.muted }]}>Backend URL</Text>
          <TextInput
            style={[styles.urlInput, { color: colors.heading, borderColor: colors.line }]}
            value={urlInput}
            onChangeText={setUrlInput}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="https://your-backend.com/api/v1"
            placeholderTextColor={colors.muted}
          />
          <PrimaryButton
            label={urlSaved ? "✓ Saved" : "Save URL"}
            onPress={handleSaveUrl}
            variant="secondary"
          />
          <Text style={[styles.connectionMeta, { color: colors.muted, marginTop: spacing.xs }]}>Restart the app after saving to apply.</Text>
          <View style={[styles.healthPanel, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
            <Text style={[styles.healthLabel, { color: colors.muted }]}>{t("current_backend")}</Text>
            <Text style={[styles.healthValue, { color: colors.heading }]}>{healthLabel}</Text>
          </View>
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.md
  },
  rootWide: {
    flexDirection: "row",
    alignItems: "stretch"
  },
  hero: {
    gap: spacing.md,
    borderRadius: radius.xl,
    padding: spacing.xxl,
    overflow: "hidden",
    position: "relative",
  },
  heroWide: {
    minHeight: 0,
    justifyContent: "center",
    flex: 1
  },
  heroBadge: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs
  },
  eyebrow: {
    color: "#7DD3FC",
    textTransform: "uppercase",
    letterSpacing: 1.4,
    fontFamily: fontFamily.heading,
    fontWeight: "700"
  },
  title: {
    fontSize: 40,
    lineHeight: 46,
    fontWeight: "900",
    fontFamily: fontFamily.display,
    letterSpacing: -1.1
  },
  subtitle: {
    fontSize: 17,
    fontFamily: fontFamily.body,
    lineHeight: 27,
    maxWidth: 520
  },
  heroStats: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap",
    marginTop: spacing.sm
  },
  heroStat: {
    minWidth: 138,
    flexGrow: 1,
    backgroundColor: "rgba(255,255,255,0.10)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs
  },
  heroStatLabel: {
    color: "#B8D1E7",
    fontSize: type.micro,
    fontFamily: fontFamily.body,
    textTransform: "uppercase",
    letterSpacing: 0.8
  },
  heroStatValue: {
    color: "#F8FBFF",
    fontSize: type.section,
    fontWeight: "800",
    fontFamily: fontFamily.heading
  },
  heroOrbPrimary: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 999,
    right: -36,
    top: -30,
    backgroundColor: "rgba(125, 211, 252, 0.16)",
  },
  heroOrbSecondary: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 999,
    left: -26,
    bottom: -24,
    backgroundColor: "rgba(199, 243, 107, 0.10)",
  },
  formColumn: {
    flex: 1,
    gap: spacing.lg
  },
  formColumnWide: {
    maxWidth: 430
  },
  modeRow: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap"
  },
  formEyebrow: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase"
  },
  formTitle: {
    fontSize: type.title,
    fontWeight: "800",
    fontFamily: fontFamily.heading
  },
  sectionTitle: {
    fontSize: type.section,
    fontWeight: "700",
    fontFamily: fontFamily.heading
  },
  sectionLabel: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginTop: spacing.xs
  },
  connectionMeta: {
    fontSize: type.caption,
    fontFamily: fontFamily.body
  },
  healthPanel: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs
  },
  healthLabel: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase"
  },
  healthValue: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading
  },
  urlInput: {
    borderWidth: 1,
    borderRadius: 6,
    padding: spacing.sm,
    fontSize: type.body,
    fontFamily: fontFamily.body,
    marginBottom: spacing.sm,
  },
});
