import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { Card } from "../components/Card";
import { PrimaryButton } from "../components/PrimaryButton";
import { useToast } from "../components/Toast";
import { useI18n } from "../i18n";
import { useApp } from "../state/AppContext";
import { fontFamily, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

type Props = {
  onOpenVehicle: () => void;
};

export function SettingsScreen({ onOpenVehicle }: Props) {
  const colors = useThemeColors();
  const { languageMode, t } = useI18n();
  const { showToast } = useToast();
  const { apiBaseUrl, healthLabel, refreshAll, session, setApiUrl, setLanguageMode, setThemeMode, setTripDetectionEnabled, signOut, themeMode, tripDetectionEnabled, vehicleProfile } = useApp();
  const isAdmin = Boolean(session?.user.is_admin);
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [saved, setSaved] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  async function handleSaveUrl() {
    await setApiUrl(urlInput);
    setSaved(true);
    showToast(t("connection_saved"));
    setTimeout(() => setSaved(false), 2000);
  }

  const categoryLabel = vehicleProfile?.category ?? "";
  const vehicleSummary = vehicleProfile
    ? [
        categoryLabel.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        vehicleProfile.licensed_years != null ? `${vehicleProfile.licensed_years} ${t("licensed_years").toLowerCase()}` : null,
        vehicleProfile.driving_days_per_week != null ? `${vehicleProfile.driving_days_per_week} ${t("driving_days_per_week").toLowerCase()}` : null,
        t(vehicleProfile.model_improvement_opt_in ? "model_opted_in" : "model_opted_out"),
      ]
        .filter(Boolean)
        .join("\n")
    : null;

  return (
    <View style={styles.root}>
      <Card>
        <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("connection")}</Text>
        <Text style={[styles.sectionTitle, { color: colors.heading }]}>{t("backend_settings")}</Text>
        <Pressable onPress={() => setAdvancedOpen((value) => !value)} accessibilityRole="button" accessibilityState={{ expanded: advancedOpen }}>
          <Text style={[styles.meta, styles.advancedToggle, { color: colors.muted }]}>{advancedOpen ? "−" : "+"} Advanced connection settings</Text>
        </Pressable>
        {advancedOpen ? <>
          <Text style={[styles.meta, { color: colors.muted }]}>Backend URL</Text>
          <TextInput
            accessibilityLabel="Backend URL"
            style={[styles.urlInput, { color: colors.heading, borderColor: colors.muted }]}
            value={urlInput}
            onChangeText={setUrlInput}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="https://your-backend.com/api/v1"
            placeholderTextColor={colors.muted}
          />
          <PrimaryButton
            label={saved ? "✓ Saved" : "Save URL"}
            onPress={handleSaveUrl}
            variant="secondary"
          />
          <Text style={[styles.meta, { color: colors.muted }]}>Restart the app after saving to apply.</Text>
        </> : null}
        <PrimaryButton label={t("refresh_data")} onPress={refreshAll} variant="secondary" />
        <Text style={[styles.meta, { color: colors.muted }]}>{`${t("connected_health")}: ${healthLabel}`}</Text>
      </Card>

      {!isAdmin ? <Card>
        <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("driver_account")}</Text>
        <Text style={[styles.sectionTitle, { color: colors.heading }]}>{t("driver_profile")}</Text>
        <Text style={[styles.meta, { color: colors.muted }]}>
          {vehicleSummary ?? t("vehicle_setup_help")}
        </Text>
        <PrimaryButton
          label={vehicleProfile ? t("edit_driver_profile") : t("save_vehicle")}
          onPress={onOpenVehicle}
          variant="secondary"
        />
      </Card> : null}

      {!isAdmin ? <Card>
        <Text style={[styles.eyebrow, { color: colors.muted }]}>Trip detection</Text>
        <Text style={[styles.sectionTitle, { color: colors.heading }]}>Automatic start and stop prompts</Text>
        <Text style={[styles.meta, { color: colors.muted }]}>
          Detect sustained motion for 60 seconds, then confirm trip start. Confirm trip end after the vehicle has remained below 3 km/h for 3 minutes.
        </Text>
        <View style={styles.themeRow}>
          <PrimaryButton
            label="Enable"
            onPress={() => void setTripDetectionEnabled(true)}
            variant={tripDetectionEnabled ? "primary" : "secondary"}
            disabled={tripDetectionEnabled}
          />
          <PrimaryButton
            label="Disable"
            onPress={() => void setTripDetectionEnabled(false)}
            variant={!tripDetectionEnabled ? "primary" : "secondary"}
            disabled={!tripDetectionEnabled}
          />
        </View>
      </Card> : null}

      <Card>
        <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("account")}</Text>
        <Text style={[styles.sectionTitle, { color: colors.heading }]}>{t("session_theme")}</Text>
        <View style={styles.themeRow}>
          <PrimaryButton label={t("light")} onPress={() => setThemeMode("light")} variant={themeMode === "light" ? "primary" : "secondary"} />
          <PrimaryButton label={t("dark")} onPress={() => setThemeMode("dark")} variant={themeMode === "dark" ? "primary" : "secondary"} />
        </View>
        <View style={styles.themeRow}>
          <PrimaryButton label={t("english")} onPress={() => setLanguageMode("en")} variant={languageMode === "en" ? "primary" : "secondary"} />
          <PrimaryButton label={t("amharic")} onPress={() => setLanguageMode("am")} variant={languageMode === "am" ? "primary" : "secondary"} />
          <PrimaryButton label={t("oromo")} onPress={() => setLanguageMode("om")} variant={languageMode === "om" ? "primary" : "secondary"} />
        </View>
        <Text style={[styles.meta, { color: colors.muted }]}>{t("session_theme_help")}</Text>
        <PrimaryButton label={t("sign_out")} onPress={signOut} variant="danger" />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.lg
  },
  eyebrow: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase"
  },
  sectionTitle: {
    fontSize: type.section,
    fontWeight: "700",
    fontFamily: fontFamily.heading
  },
  meta: {
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 21
  },
  themeRow: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap"
  },
  urlInput: {
    borderWidth: 1,
    borderRadius: 6,
    padding: spacing.sm,
    fontSize: type.body,
    fontFamily: fontFamily.body,
    marginBottom: spacing.sm,
  },
  advancedToggle: {
    paddingVertical: spacing.sm,
    fontWeight: "700",
  },
});
