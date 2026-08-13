import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "../components/Card";
import { PrimaryButton } from "../components/PrimaryButton";
import { TextField } from "../components/TextField";
import { useI18n } from "../i18n";
import * as api from "../lib/api";
import { useApp } from "../state/AppContext";
import type { VehicleCategoryOption, VehicleProfile } from "../types/api";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

const SIZE_CLASSES = ["compact", "midsize", "large"] as const;
const DRIVE_TYPES = ["fwd", "rwd", "awd", "4wd"] as const;

type Props = {
  onDone: () => void;
};

export function VehicleSetupScreen({ onDone }: Props) {
  const colors = useThemeColors();
  const { t } = useI18n();
  const { apiBaseUrl, busy, error, saveVehicleProfile, session, vehicleProfile } = useApp();

  const [categories, setCategories] = useState<VehicleCategoryOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [category, setCategory] = useState<string>(vehicleProfile?.category ?? "");
  const [makeModel, setMakeModel] = useState<string>(vehicleProfile?.make_model ?? "");
  const [sizeClass, setSizeClass] = useState<string | null>(vehicleProfile?.size_class ?? null);
  const [driveType, setDriveType] = useState<string | null>(vehicleProfile?.drive_type ?? null);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  useEffect(() => {
    if (!session) {
      return;
    }
    let disposed = false;
    setLoadingOptions(true);
    api
      .getVehicleOptions(apiBaseUrl, session.token.access_token)
      .then((options) => {
        if (!disposed) {
          setCategories(options);
        }
      })
      .catch(() => {
        // Fall back to a static list so onboarding still works offline.
        if (!disposed) {
          setCategories([
            { key: "sedan", label: "Sedan", mass_kg: "1400" },
            { key: "suv", label: "SUV", mass_kg: "2100" },
            { key: "pickup", label: "Pickup", mass_kg: "2300" },
            { key: "van", label: "Van", mass_kg: "2600" },
            { key: "bus", label: "Bus", mass_kg: "11000" },
            { key: "heavy_truck", label: "Heavy truck", mass_kg: "18000" },
            { key: "tractor_trailer", label: "Tractor-trailer", mass_kg: "36000" },
            { key: "other", label: "Other", mass_kg: "1600" },
          ]);
        }
      })
      .finally(() => {
        if (!disposed) {
          setLoadingOptions(false);
        }
      });
    return () => {
      disposed = true;
    };
  }, [apiBaseUrl, session]);

  const selectedCategory = useMemo(
    () => categories.find((item) => item.key === category) ?? null,
    [categories, category]
  );

  async function handleSave() {
    if (!category || saving) {
      return;
    }
    setSaving(true);
    try {
      await saveVehicleProfile({
        category,
        make_model: makeModel.trim() || null,
        size_class: sizeClass,
        drive_type: driveType,
      });
      setSavedFlash(true);
      setTimeout(() => {
        setSavedFlash(false);
        onDone();
      }, 700);
    } finally {
      setSaving(false);
    }
  }

  function renderChips<T extends string>(
    options: Array<{ value: T; label: string }>,
    selected: T | null,
    onSelect: (value: T) => void
  ) {
    return (
      <View style={styles.chipRow}>
        {options.map((option) => {
          const active = selected === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onSelect(option.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.lime : colors.panelRaised,
                  borderColor: active ? "rgba(199,243,107,0.4)" : colors.line,
                },
              ]}
            >
              <Text style={[styles.chipLabel, { color: active ? colors.ink : colors.heading }]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
    );
  }

  if (loadingOptions && !categories.length) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator color={colors.accentStrong} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Card>
        <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("your_vehicle")}</Text>
        <Text style={[styles.title, { color: colors.heading }]}>{t("vehicle_setup")}</Text>
        <Text style={[styles.meta, { color: colors.muted }]}>{t("vehicle_setup_help")}</Text>

        <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("vehicle_category")}</Text>
        {renderChips(
          categories.map((item) => ({ value: item.key as string, label: item.label })),
          category,
          setCategory
        )}
        {selectedCategory ? (
          <Text style={[styles.meta, { color: colors.muted }]}>
            {t("vehicle_mass")}: {selectedCategory.mass_kg} kg
          </Text>
        ) : null}

        <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("size_class")}</Text>
        {renderChips(
          SIZE_CLASSES.map((value) => ({ value, label: t(value) })),
          sizeClass,
          (value) => setSizeClass(value === sizeClass ? null : value)
        )}

        <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("drive_type")}</Text>
        {renderChips(
          DRIVE_TYPES.map((value) => ({ value, label: t(value === "4wd" ? "four_wd" : value) })),
          driveType,
          (value) => setDriveType(value === driveType ? null : value)
        )}

        <TextField
          label={t("vehicle_type")}
          value={makeModel}
          onChangeText={setMakeModel}
          placeholder={t("vehicle_type_placeholder")}
          autoCapitalize="sentences"
        />

        <View style={[styles.tuningNote, { backgroundColor: colors.darkSurface, borderColor: colors.line }]}>
          <Text style={[styles.tuningTitle, { color: colors.heading }]}>{t("detection_tuning")}</Text>
          <Text style={[styles.meta, { color: colors.muted }]}>{t("detection_tuning_help")}</Text>
        </View>

        {error ? (
          <Text style={[styles.meta, { color: colors.highRisk }]} numberOfLines={2}>
            {error}
          </Text>
        ) : null}

        <PrimaryButton
          label={savedFlash ? t("vehicle_updated") : t("save_vehicle")}
          onPress={handleSave}
          loading={saving || busy}
          disabled={!category}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.lg,
    maxWidth: 560,
    alignSelf: "center",
    width: "100%",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  eyebrow: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  title: {
    fontSize: type.title,
    fontWeight: "800",
    fontFamily: fontFamily.display,
  },
  meta: {
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 21,
  },
  fieldLabel: {
    marginTop: spacing.sm,
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  chip: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  chipLabel: {
    fontSize: type.caption,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
  },
  tuningNote: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  tuningTitle: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
  },
});
