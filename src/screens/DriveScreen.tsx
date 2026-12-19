import React, { useEffect, useState } from "react";
import { Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Location from "expo-location";

import { Card } from "../components/Card";
import { PrimaryButton } from "../components/PrimaryButton";
import { StatusPill } from "../components/StatusPill";
import { useI18n } from "../i18n";
import { formatDateTime, formatTimeAgo, normalizedRiskLevel, titleCase } from "../lib/format";
import { useApp } from "../state/AppContext";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";
import { LiveTripMonitor } from "./LiveTripMonitor";

type Props = {
  onStartTrip: () => void;
  onOpenResults: () => void;
  onFinalized?: (tripId: string) => void;
};

type AlertLabelKey =
  | "alert_hard_brake"
  | "alert_emergency_brake"
  | "alert_hard_accel"
  | "alert_aggressive_turn"
  | "alert_overspeed"
  | "alert_severe_overspeed"
  | "alert_unstable_motion";

function alertLabelKey(eventType: string): AlertLabelKey {
  switch (eventType) {
    case "emergency_brake":
      return "alert_emergency_brake";
    case "hard_accel":
      return "alert_hard_accel";
    case "aggressive_turn":
      return "alert_aggressive_turn";
    case "overspeed":
      return "alert_overspeed";
    case "severe_overspeed":
      return "alert_severe_overspeed";
    case "unstable_motion":
      return "alert_unstable_motion";
    case "hard_brake":
    default:
      return "alert_hard_brake";
  }
}

export function DriveScreen({ onStartTrip, onOpenResults, onFinalized }: Props) {
  const colors = useThemeColors();
  const { t, translateDynamic } = useI18n();
  const [locationGranted, setLocationGranted] = useState(Platform.OS === "web");
  const [locationCanAskAgain, setLocationCanAskAgain] = useState(true);
  const [, setNow] = useState(Date.now());
  const {
    activeTrip,
    bufferedSampleCount,
    busy,
    dismissLiveAlert,
    endTrip,
    finalizeTrip,
    latestResult,
    liveAlerts,
    pendingFinalizeTrip,
    phoneHandlingActive,
    persistedQueuedCount,
    uploadSensorBatch,
    uploadedBurstCount,
  } = useApp();

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (Platform.OS === "web") return;
    let active = true;
    void Location.getForegroundPermissionsAsync().then((permission) => {
      if (active) {
        setLocationGranted(permission.granted);
        setLocationCanAskAgain(permission.canAskAgain);
      }
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  async function handleFinalizeTrip() {
    const finalizedTripId = await finalizeTrip();
    if (finalizedTripId && onFinalized) {
      await onFinalized(finalizedTripId);
    }
  }

  const divider1 = <View key="d1" style={[styles.statDivider, { backgroundColor: colors.line }]} />;
  const divider2 = <View key="d2" style={[styles.statDivider, { backgroundColor: colors.line }]} />;

  const visibleAlerts = activeTrip ? liveAlerts : [];

  return (
    <View style={styles.root}>
      {activeTrip && phoneHandlingActive ? (
        <View style={[styles.alertBanner, styles.handlingBanner]}
          accessibilityRole="alert"
        >
          <View style={[styles.alertDot, { backgroundColor: "#F5A623" }]} />
          <View style={styles.alertCopy}>
            <Text style={[styles.alertTitle, { color: "#FFF3D6" }]} numberOfLines={2}>
              {t("phone_handling_warning")}
            </Text>
            <Text style={[styles.alertMeta, { color: "#E8D9B5" }]}>
              {t("phone_handling_hint")}
            </Text>
          </View>
        </View>
      ) : null}
      {visibleAlerts.length > 0 ? (
        <View style={styles.alertStack}>
          <Text style={[styles.alertEyebrow, { color: colors.muted }]}>{t("live_alerts")}</Text>
          {visibleAlerts.map((item) => {
            const event = item.message.event;
            const isAccident = item.message.type === "accident_alert";
            const isEmergency =
              isAccident ||
              event?.event_type === "emergency_brake" ||
              event?.event_type === "severe_overspeed";
            const title = isAccident
              ? t("alert_accident")
              : t(alertLabelKey(event?.event_type || "hard_brake"));
            const value = isAccident
              ? item.message.confidence != null
                ? `${Math.round(item.message.confidence * 100)}%`
                : ""
              : event
                ? `${Math.abs(event.value).toFixed(1)}`
                : "";
            return (
              <Pressable
                key={item.id}
                onPress={() => dismissLiveAlert(item.id)}
                style={[
                  styles.alertBanner,
                  {
                    backgroundColor: isEmergency ? "#3D1418" : colors.panelRaised,
                    borderColor: isEmergency ? "#8A2B31" : colors.line,
                  },
                ]}
              >
                <View style={[styles.alertDot, { backgroundColor: isEmergency ? colors.highRisk : colors.accentStrong }]} />
                <View style={styles.alertCopy}>
                  <Text
                    style={[
                      styles.alertTitle,
                      { color: isEmergency ? "#FFE3E5" : colors.heading },
                    ]}
                    numberOfLines={2}
                  >
                    {title}
                  </Text>
                  <Text style={[styles.alertMeta, { color: colors.muted }]}>{"\u00b7"} {formatTimeAgo(item.message.sent_at)}</Text>
                </View>
                <Text style={[styles.alertValue, { color: colors.muted }]}>
                  {value}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {activeTrip ? (
        <LiveTripMonitor onSync={uploadSensorBatch} onEndTrip={endTrip} busy={busy} />
      ) : (
        <Card>
          {pendingFinalizeTrip ? (
          <>
            <StatusPill label={t("trip_ended")} tone="warn" />
            <View style={styles.compactRow}>
              {[
                <View key="s1" style={styles.stat}>
                  <Text style={[styles.statValue, { color: colors.text }]}>{uploadedBurstCount}</Text>
                  <Text style={[styles.statLabel, { color: colors.muted }]}>{t("samples_uploaded")}</Text>
                </View>,
                divider1,
                <View key="s2" style={styles.stat}>
                  <Text style={[styles.statValue, { color: colors.text }]}>{bufferedSampleCount + persistedQueuedCount}</Text>
                  <Text style={[styles.statLabel, { color: colors.muted }]}>{t("samples_queued")}</Text>
                </View>,
              ]}
            </View>
            <View style={styles.metaRow}>
              <Text style={[styles.metaText, { color: colors.muted }]}>
                {formatDateTime(pendingFinalizeTrip.started_at)} {'\u2192'} {formatDateTime(pendingFinalizeTrip.ended_at)}
              </Text>
            </View>
            <PrimaryButton label={t("finalize_trip")} onPress={handleFinalizeTrip} loading={busy} />
          </>
        ) : (
          <>
            <Text style={[styles.prompt, { color: colors.muted }]}>{t("location_access_intro")}</Text>
            {!locationGranted && Platform.OS !== "web" ? (
              <View style={styles.permissionRecovery}>
                <Text style={[styles.prompt, { color: colors.highRisk }]}>{t("location_access_denied")}</Text>
                {!locationCanAskAgain ? <PrimaryButton label={t("open_app_settings")} onPress={() => void Linking.openSettings()} variant="secondary" /> : null}
              </View>
            ) : null}
            <Text style={[styles.safetyNote, { color: colors.muted }]}>{t("park_before_controls")}</Text>
            <Text style={[styles.prompt, { color: colors.muted }]}>{t("no_active_trip_prompt")}</Text>
            <PrimaryButton label={t("start_trip")} onPress={onStartTrip} loading={busy} />
          </>
        )}
        </Card>
      )}
      {latestResult ? (
        <Card>
          <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("latest_finalized_trip")}</Text>
          <View style={styles.compactRow}>
            {[
              <View key="s1" style={styles.stat}>
                <Text style={[styles.statValue, { color: colors.heading }]}>
                  {latestResult.score?.toString() || "--"}
                </Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>{t("today_score")}</Text>
              </View>,
              divider1,
              <View key="s2" style={styles.stat}>
                <Text style={[styles.statValue, styles.statValueSmall, { color: colors.accentStrong }]}>
                  {translateDynamic(titleCase(normalizedRiskLevel(latestResult.risk_level)))}
                </Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>{t("risk")}</Text>
              </View>,
              divider2,
              <View key="s3" style={styles.stat}>
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {String(latestResult.events_generated || 0)}
                </Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>{t("events")}</Text>
              </View>,
            ]}
          </View>
          <PrimaryButton
            label={t("open_trip_results")}
            onPress={onOpenResults}
            variant="secondary"
          />
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.lg,
  },
  handlingBanner: {
    backgroundColor: "#3A2E12",
    borderColor: "#8A6A1F",
    marginBottom: spacing.sm,
  },
  alertStack: {
    gap: spacing.xs,
  },
  alertEyebrow: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  alertDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  alertCopy: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    flexWrap: "wrap",
  },
  alertTitle: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    flexShrink: 1,
  },
  alertMeta: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
  },
  alertValue: {
    fontSize: type.section,
    fontWeight: "800",
    fontFamily: fontFamily.display,
  },
  eyebrow: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: spacing.xs,
  },
  elapsed: {
    fontSize: type.hero,
    fontWeight: "800",
    fontFamily: fontFamily.display,
    letterSpacing: -0.5,
    lineHeight: type.hero * 1.15,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  compactRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  statValue: {
    fontSize: type.title,
    fontWeight: "800",
    fontFamily: fontFamily.display,
  },
  statValueSmall: {
    fontSize: type.section,
  },
  statLabel: {
    fontSize: type.caption,
    fontWeight: "600",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  statDivider: {
    width: 1,
    height: 32,
    marginHorizontal: spacing.sm,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  metaText: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
    lineHeight: 18,
  },
  metaBullet: {
    fontSize: type.caption,
    lineHeight: 18,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  prompt: {
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  safetyNote: {
    fontSize: type.caption,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    lineHeight: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: "rgba(245,166,35,0.12)",
    borderRadius: radius.sm,
  },
  permissionRecovery: {
    gap: spacing.sm,
  },
  reasonText: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
});
