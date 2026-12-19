import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "../components/Card";
import { SuccessCheck } from "../components/Motion";
import { PrimaryButton } from "../components/PrimaryButton";
import { TextField } from "../components/TextField";
import { useToast } from "../components/Toast";
import { useI18n, type TranslationKey } from "../i18n";
import * as api from "../lib/api";
import { useApp } from "../state/AppContext";
import type { VehicleCategoryOption, VehicleProfileInput } from "../types/api";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

const SIZE_CLASSES = ["compact", "midsize", "large"] as const;
const DRIVE_TYPES = ["fwd", "rwd", "awd", "4wd"] as const;
const TRANSMISSIONS = ["auto", "manual"] as const;
const PHONE_PLACEMENTS = ["mount_dashboard", "cupholder", "pocket", "lap"] as const;
const LOAD_LEVELS = ["light", "normal", "heavy"] as const;
const ROAD_CONTEXTS = ["city", "highway", "mixed"] as const;
const PRIMARY_USES = ["personal", "commute", "delivery", "passenger_service", "freight", "public_service", "other"] as const;
const DAY_PARTS = ["day", "night", "mixed"] as const;
const ROAD_SURFACES = ["paved", "mixed", "unpaved"] as const;

const STEP_COUNT = 7;

type Props = {
  onDone: () => void;
};

export function VehicleSetupScreen({ onDone }: Props) {
  const colors = useThemeColors();
  const { showToast } = useToast();
  const { t } = useI18n();
  const { apiBaseUrl, busy, error, saveVehicleProfile, session, vehicleProfile } = useApp();

  const [categories, setCategories] = useState<VehicleCategoryOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [step, setStep] = useState(0);

  const [category, setCategory] = useState<string>(vehicleProfile?.category ?? "");
  const [makeModel, setMakeModel] = useState<string>(vehicleProfile?.make_model ?? "");
  const [sizeClass, setSizeClass] = useState<string | null>(vehicleProfile?.size_class ?? null);
  const [driveType, setDriveType] = useState<string | null>(vehicleProfile?.drive_type ?? null);
  const [transmission, setTransmission] = useState<string | null>(vehicleProfile?.transmission ?? null);
  const [phonePlacement, setPhonePlacement] = useState<string | null>(
    vehicleProfile?.phone_placement ?? null
  );
  const [loadLevel, setLoadLevel] = useState<string | null>(vehicleProfile?.load_level ?? null);
  const [roadContext, setRoadContext] = useState<string | null>(vehicleProfile?.road_context ?? null);
  const [licensedYears, setLicensedYears] = useState(vehicleProfile?.licensed_years?.toString() ?? "");
  const [drivingDays, setDrivingDays] = useState(vehicleProfile?.driving_days_per_week?.toString() ?? "");
  const [weeklyHours, setWeeklyHours] = useState(vehicleProfile?.weekly_driving_hours?.toString() ?? "");
  const [primaryUse, setPrimaryUse] = useState<string | null>(vehicleProfile?.primary_use ?? null);
  const [timeOfDay, setTimeOfDay] = useState<string | null>(vehicleProfile?.typical_time_of_day ?? null);
  const [roadSurface, setRoadSurface] = useState<string | null>(vehicleProfile?.road_surface ?? null);
  const [safetyTrainingChoice, setSafetyTrainingChoice] = useState<"yes" | "no" | null>(
    vehicleProfile?.safety_training == null ? null : vehicleProfile.safety_training ? "yes" : "no"
  );
  const [modelImprovementOptIn, setModelImprovementOptIn] = useState(vehicleProfile?.model_improvement_opt_in ?? false);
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
            { key: "sedan", label: "Sedan", mass_kg: 1400 },
            { key: "suv", label: "SUV", mass_kg: 2100 },
            { key: "pickup", label: "Pickup", mass_kg: 2300 },
            { key: "van", label: "Van", mass_kg: 2600 },
            { key: "bus", label: "Bus", mass_kg: 11000 },
            { key: "heavy_truck", label: "Heavy truck", mass_kg: 18000 },
            { key: "tractor_trailer", label: "Tractor-trailer", mass_kg: 36000 },
            { key: "other", label: "Other", mass_kg: 1600 },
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

  const canAdvance = useMemo(() => {
    switch (step) {
      case 0:
        return !!category;
      case 3:
        return isOptionalNumberInRange(licensedYears, 0, 70, true);
      case 4:
        return isOptionalNumberInRange(drivingDays, 0, 7, true) && isOptionalNumberInRange(weeklyHours, 0, 120, false);
      default:
        return true;
    }
  }, [step, category, licensedYears, drivingDays, weeklyHours]);

  async function handleSave() {
    if (saving) {
      return;
    }
    setSaving(true);
    try {
      const input: VehicleProfileInput = {
        category,
        make_model: makeModel.trim() || null,
        size_class: sizeClass,
        drive_type: driveType,
        transmission,
        phone_placement: phonePlacement,
        load_level: loadLevel,
        road_context: roadContext,
        licensed_years: optionalNumber(licensedYears),
        driving_days_per_week: optionalNumber(drivingDays),
        weekly_driving_hours: optionalNumber(weeklyHours),
        primary_use: primaryUse,
        typical_time_of_day: timeOfDay,
        road_surface: roadSurface,
        safety_training: safetyTrainingChoice === "yes" ? true : safetyTrainingChoice === "no" ? false : null,
        model_improvement_opt_in: modelImprovementOptIn,
        onboarding_version: 2,
      };
      await saveVehicleProfile(input);
      setSavedFlash(true);
      showToast(t("vehicle_updated"));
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
    onSelect: (value: T) => void,
    toggleable = true
  ) {
    return (
      <View style={styles.chipRow}>
        {options.map((option) => {
          const active = selected === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(option.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.lime : colors.panelRaised,
                  borderColor: active ? "rgba(199,243,107,0.4)" : colors.line,
                },
              ]}
            >
              <Text style={[styles.chipLabel, { color: active ? colors.ink : colors.heading }]}>
                {option.label}
              </Text>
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

  const stepTitles = [
    t("vehicle_setup"),
    t("step_vehicle_title"),
    t("step_drivetrain_title"),
    t("step_experience_title"),
    t("step_routine_title"),
    t("step_sensing_title"),
    t("model_data_choice"),
  ];
  const stepHelps = [
    t("vehicle_setup_help"),
    t("step_vehicle_help"),
    t("step_drivetrain_help"),
    t("step_experience_help"),
    t("step_routine_help"),
    t("step_sensing_help"),
    t("model_data_choice_help"),
  ];

  return (
    <View style={styles.root}>
      <Card>
        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("your_vehicle")}</Text>
            <Text style={[styles.title, { color: colors.heading }]}>{stepTitles[step]}</Text>
            <Text style={[styles.meta, { color: colors.muted }]}>{stepHelps[step]}</Text>
          </View>
        </View>

        {/* Progress dots */}
        <View style={styles.dots}>
          {Array.from({ length: STEP_COUNT }, (_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                {
                  backgroundColor: i <= step ? colors.lime : colors.line,
                  width: i === step ? 20 : 8,
                },
              ]}
            />
          ))}
        </View>
        <Text style={[styles.stepLabel, { color: colors.muted }]}>
          {t("step_of").replace("{current}", String(step + 1)).replace("{total}", String(STEP_COUNT))}
        </Text>

        {step === 0 ? (
          <>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("vehicle_category")}</Text>
            {renderChips(
              categories.map((item) => ({ value: item.key as string, label: item.label })),
              category,
              setCategory,
              false
            )}
            {selectedCategory ? (
              <Text style={[styles.meta, { color: colors.muted }]}>
                {t("vehicle_mass")}: {selectedCategory.mass_kg} kg
              </Text>
            ) : null}
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("vehicle_type")}</Text>
            <TextField
              label=""
              value={makeModel}
              onChangeText={setMakeModel}
              placeholder={t("vehicle_type_placeholder")}
              autoCapitalize="sentences"
            />
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("size_class")}</Text>
            {renderChips(
              SIZE_CLASSES.map((value) => ({ value, label: t(value) })),
              sizeClass,
              (value) => setSizeClass(value === sizeClass ? null : value)
            )}
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("drive_type")}</Text>
            {renderChips(
              DRIVE_TYPES.map((value) => ({ value, label: t(value === "4wd" ? "four_wd" : value) })),
              driveType,
              (value) => setDriveType(value === driveType ? null : value)
            )}
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("transmission")}</Text>
            {renderChips(
              TRANSMISSIONS.map((value) => ({ value, label: t(value) })),
              transmission,
              (value) => setTransmission(value === transmission ? null : value)
            )}
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("licensed_years")}</Text>
            <TextField label="" value={licensedYears} onChangeText={(value) => setLicensedYears(value.replace(/[^0-9]/g, ""))} placeholder="0–70" keyboardType="number-pad" />
            {!isOptionalNumberInRange(licensedYears, 0, 70, true) ? <Text style={[styles.meta, { color: colors.highRisk }]}>{t("number_range_help")}</Text> : null}
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("safety_training")}</Text>
            {renderChips(
              (["yes", "no"] as const).map((value) => ({ value, label: t(value === "yes" ? "training_yes" : "training_no") })),
              safetyTrainingChoice,
              setSafetyTrainingChoice
            )}
          </>
        ) : null}

        {step === 4 ? (
          <>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("driving_days_per_week")}</Text>
            <TextField label="" value={drivingDays} onChangeText={(value) => setDrivingDays(value.replace(/[^0-9]/g, ""))} placeholder="0–7" keyboardType="number-pad" />
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("weekly_driving_hours")}</Text>
            <TextField label="" value={weeklyHours} onChangeText={(value) => setWeeklyHours(value.replace(/[^0-9.]/g, ""))} placeholder="0–120" keyboardType="decimal-pad" />
            {!isOptionalNumberInRange(drivingDays, 0, 7, true) || !isOptionalNumberInRange(weeklyHours, 0, 120, false) ? <Text style={[styles.meta, { color: colors.highRisk }]}>{t("number_range_help")}</Text> : null}
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("primary_driving_use")}</Text>
            {renderChips(
              PRIMARY_USES.map((value) => ({ value, label: t(`use_${value}` as TranslationKey) })),
              primaryUse,
              (value) => setPrimaryUse(value === primaryUse ? null : value)
            )}
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("typical_time_of_day")}</Text>
            {renderChips(
              DAY_PARTS.map((value) => ({ value, label: t(value === "day" ? "daytime" : value === "night" ? "nighttime" : "mixed") })),
              timeOfDay,
              (value) => setTimeOfDay(value === timeOfDay ? null : value)
            )}
          </>
        ) : null}

        {step === 5 ? (
          <>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("phone_placement")}</Text>
            {renderChips(
              PHONE_PLACEMENTS.map((value) => ({ value, label: t(value) })),
              phonePlacement,
              (value) => setPhonePlacement(value === phonePlacement ? null : value)
            )}
            <Text style={[styles.meta, { color: colors.muted }]}>{t("phone_placement_help")}</Text>

            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("load_level")}</Text>
            {renderChips(
              LOAD_LEVELS.map((value) => ({ value, label: t(value === "light" ? "load_light" : value === "normal" ? "load_normal" : "load_heavy") })),
              loadLevel,
              (value) => setLoadLevel(value === loadLevel ? null : value)
            )}
            <Text style={[styles.meta, { color: colors.muted }]}>{t("load_level_help")}</Text>

            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("road_context")}</Text>
            {renderChips(
              ROAD_CONTEXTS.map((value) => ({ value, label: t(value) })),
              roadContext,
              (value) => setRoadContext(value === roadContext ? null : value)
            )}
            <Text style={[styles.meta, { color: colors.muted }]}>{t("road_context_help")}</Text>
            <Text style={[styles.fieldLabel, { color: colors.muted }]}>{t("road_surface")}</Text>
            {renderChips(
              ROAD_SURFACES.map((value) => ({ value, label: t(value === "paved" ? "surface_paved" : value === "mixed" ? "surface_mixed" : "surface_unpaved") })),
              roadSurface,
              (value) => setRoadSurface(value === roadSurface ? null : value)
            )}
          </>
        ) : null}

        {step === 6 ? (
          <>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: modelImprovementOptIn }}
              onPress={() => setModelImprovementOptIn((current) => !current)}
              style={[styles.consentRow, { borderColor: colors.line, backgroundColor: colors.panelRaised }]}
            >
              <View style={[styles.checkbox, { borderColor: modelImprovementOptIn ? colors.lime : colors.muted, backgroundColor: modelImprovementOptIn ? colors.lime : "transparent" }]}>
                <SuccessCheck checked={modelImprovementOptIn} color={colors.ink} size={16} />
              </View>
              <View style={styles.consentCopy}>
                <Text style={[styles.consentTitle, { color: colors.heading }]}>{t("model_improvement_opt_in")}</Text>
                <Text style={[styles.meta, { color: colors.muted }]}>{t("model_improvement_help")}</Text>
              </View>
            </Pressable>
            <Text style={[styles.meta, { color: colors.muted }]}>{t("profile_data_note")}</Text>
            <View style={[styles.summaryCard, { backgroundColor: colors.darkSurface, borderColor: colors.line }]}>
              <SummaryRow label={t("vehicle_category")} value={selectedCategory?.label ?? t("vehicle_setup")} />
              <SummaryRow label={t("vehicle_type")} value={makeModel.trim() || "—"} />
              <SummaryRow label={t("size_class")} value={sizeClass ? t(sizeClass as TranslationKey) : "—"} />
              <SummaryRow
                label={t("drive_type")}
                value={driveType ? t(driveType === "4wd" ? "four_wd" : (driveType as TranslationKey)) : "—"}
              />
              <SummaryRow label={t("transmission")} value={transmission ? t(transmission as TranslationKey) : "—"} />
              <SummaryRow
                label={t("phone_placement")}
                value={phonePlacement ? t(phonePlacement as TranslationKey) : "—"}
              />
              <SummaryRow label={t("load_level")} value={loadLevel ? t(loadLevel as TranslationKey) : "—"} />
              <SummaryRow label={t("road_context")} value={roadContext ? t(roadContext as TranslationKey) : "—"} />
              <SummaryRow label={t("licensed_years")} value={licensedYears || "—"} />
              <SummaryRow label={t("driving_days_per_week")} value={drivingDays || "—"} />
              <SummaryRow label={t("weekly_driving_hours")} value={weeklyHours || "—"} />
              <SummaryRow label={t("primary_driving_use")} value={primaryUse ? t(`use_${primaryUse}` as TranslationKey) : "—"} />
              <SummaryRow label={t("typical_time_of_day")} value={timeOfDay ? t(timeOfDay === "day" ? "daytime" : timeOfDay === "night" ? "nighttime" : "mixed") : "—"} />
              <SummaryRow label={t("road_surface")} value={roadSurface ? t(roadSurface === "paved" ? "surface_paved" : roadSurface === "mixed" ? "surface_mixed" : "surface_unpaved") : "—"} />
              <SummaryRow label={t("safety_training")} value={safetyTrainingChoice ? t(safetyTrainingChoice === "yes" ? "training_yes" : "training_no") : "—"} />
              <SummaryRow label={t("model_improvement_opt_in")} value={t(modelImprovementOptIn ? "model_opted_in" : "model_opted_out")} />
              {selectedCategory ? (
                <SummaryRow label={t("vehicle_mass")} value={`${selectedCategory.mass_kg} kg`} />
              ) : null}
            </View>
            <View style={[styles.tuningNote, { backgroundColor: colors.darkSurface, borderColor: colors.line }]}>
              <Text style={[styles.tuningTitle, { color: colors.heading }]}>{t("detection_tuning")}</Text>
              <Text style={[styles.meta, { color: colors.muted }]}>{t("detection_tuning_help")}</Text>
            </View>
          </>
        ) : null}

        {error ? (
          <Text style={[styles.meta, { color: colors.highRisk }]} numberOfLines={2}>
            {error}
          </Text>
        ) : null}

        <View style={styles.footerRow}>
          {step > 0 ? (
            <PrimaryButton
              label={t("back")}
              onPress={() => setStep((s) => s - 1)}
              loading={false}
              disabled={saving}
              variant="secondary"
            />
          ) : null}
          {step < STEP_COUNT - 1 ? (
            <PrimaryButton
              label={t("next")}
              onPress={() => setStep((s) => s + 1)}
              loading={false}
              disabled={!canAdvance}
            />
          ) : (
            <PrimaryButton
              label={savedFlash ? t("vehicle_updated") : t("finish")}
              onPress={handleSave}
              loading={saving || busy}
              disabled={!category}
            />
          )}
        </View>
      </Card>
    </View>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  const colors = useThemeColors();
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.summaryValue, { color: colors.heading }]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function optionalNumber(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

function isOptionalNumberInRange(value: string, min: number, max: number, wholeNumber: boolean): boolean {
  if (value.trim() === "") return true;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max && (!wholeNumber || Number.isInteger(number));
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
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  headerCopy: {
    flex: 1,
    gap: spacing.xs,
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
  dots: {
    flexDirection: "row",
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  stepLabel: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
    marginTop: spacing.xs,
  },
  summaryCard: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  summaryLabel: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
  },
  summaryValue: {
    fontSize: type.caption,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    flexShrink: 1,
  },
  tuningNote: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  consentRow: { flexDirection: "row", alignItems: "flex-start", gap: spacing.md, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.sm },
  consentCopy: { flex: 1, gap: spacing.xs },
  consentTitle: { fontSize: type.body, fontWeight: "800", lineHeight: 21 },
  checkbox: { width: 24, height: 24, borderWidth: 2, borderRadius: 6, alignItems: "center", justifyContent: "center", marginTop: 1 },
  tuningTitle: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
    marginTop: spacing.md,
  },
});
