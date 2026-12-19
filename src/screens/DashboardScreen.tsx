import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { Card } from "../components/Card";
import { Reveal } from "../components/Motion";
import { AnimatedScoreRing } from "../components/AnimatedScoreRing";
import { MetricTile } from "../components/MetricTile";
import { PrimaryButton } from "../components/PrimaryButton";
import { StatusPill } from "../components/StatusPill";
import { useI18n } from "../i18n";
import { dateValueOf, formatDayDateTime, formatDurationSince, formatPercent, formatWholeNumber, normalizedRiskLevel, riskTone, titleCase } from "../lib/format";
import { useApp } from "../state/AppContext";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";
import { groupEventsByType } from "../lib/format";

type Props = {
  onOpenDrive: () => void;
  onOpenResults: () => void;
  onOpenTrip: (tripId: string) => Promise<void>;
  onStartTrip: () => Promise<void>;
};

export function DashboardScreen({ onOpenDrive, onOpenResults, onOpenTrip, onStartTrip }: Props) {
  const colors = useThemeColors();
  const { t, translateDynamic } = useI18n();
  const { width } = useWindowDimensions();
  const [, setNow] = useState(Date.now());
  const {
    activeTrip,
    bufferedSampleCount,
    captureMode,
    endTrip,
    latestResult,
    pendingFinalizeTrip,
    reviewItems,
    trips,
    uploadedBurstCount,
  } = useApp();
  const isWide = width >= 1120;
  const shouldStackUploadHealth = width < 900;
  const isCompact = width < 560;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const scoredTrips = useMemo(
    () =>
      [...trips]
        .filter((trip) => trip.score !== null && trip.score !== undefined)
        .sort((left, right) => {
          const leftTime = dateValueOf(left.processed_at || left.ended_at || left.started_at);
          const rightTime = dateValueOf(right.processed_at || right.ended_at || right.started_at);
          return rightTime - leftTime;
        }),
    [trips]
  );
  const latestCompletedTrip = scoredTrips[0] ?? null;
  const latestReview = latestCompletedTrip ? reviewItems.find((item) => item.trip_id === latestCompletedTrip.id) : reviewItems[0];
  const reasons = latestResult?.reasons?.slice(0, 3) || latestReview?.reasons?.slice(0, 3) || [];
  const generatedEvents = latestResult?.events?.length ? latestResult.events : latestReview?.generated_events || [];
  const tripStateLabel = activeTrip ? t("trip_in_progress") : pendingFinalizeTrip ? t("ready_to_finalize") : t("no_active_trip");
  const tripStateTone = activeTrip ? "good" : pendingFinalizeTrip ? "warn" : "neutral";
  const primaryActionLabel = activeTrip ? t("open_live_trip") : pendingFinalizeTrip ? t("finalize_workflow") : t("start_monitoring");
  const primaryActionHandler = activeTrip ? onOpenDrive : pendingFinalizeTrip ? onOpenDrive : onStartTrip;

  // Today's Summary: aggregate stats from scored trips
  const todaySummary = useMemo(() => {
    const scored = scoredTrips;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const todayTrips = scored.filter((trip) => {
      const tripTime = dateValueOf(trip.processed_at || trip.ended_at || trip.started_at);
      return tripTime >= startOfToday;
    });
    const tripPool = todayTrips.length >= 3 ? todayTrips : scored.slice(0, 5);
    const avgScore =
      tripPool.length > 0
        ? Math.round(tripPool.reduce((sum, trip) => sum + (trip.score ?? 0), 0) / tripPool.length)
        : null;
    const avgConfidence =
      tripPool.length > 0
        ? tripPool.reduce((sum, trip) => sum + (trip.confidence ?? 0), 0) / tripPool.length
        : null;
    const trend =
      tripPool.length >= 2
        ? tripPool[0].score ?? 0 > (tripPool[tripPool.length - 1].score ?? 0)
          ? "up"
          : tripPool[0].score ?? 0 < (tripPool[tripPool.length - 1].score ?? 0)
            ? "down"
            : "flat"
        : "flat";
    const scopeLabel = todayTrips.length >= 3 ? t("today_summary") : t("recent_trips");
    return { avgScore, avgConfidence, tripCount: tripPool.length, trend, scopeLabel };
  }, [scoredTrips, t]);
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [eventsExpanded, setEventsExpanded] = useState(true);
  const summaryAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(summaryAnim, {
      toValue: summaryExpanded ? 1 : 0,
      duration: 280,
      useNativeDriver: false,
    }).start();
  }, [summaryExpanded, summaryAnim]);

  const summaryMaxHeight = summaryAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 200],
  });

  return (
    <View style={styles.root}>
      {/* Today's Summary — collapsible */}
      <Card delay={40} interactive>
        <Pressable
          onPress={() => setSummaryExpanded((prev) => !prev)}
          style={styles.summaryHeader}
          accessibilityRole="button"
          accessibilityState={{ expanded: summaryExpanded }}
        >
          <View style={styles.summaryHeaderLeft}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("recent_trips")}</Text>
            <View style={styles.summaryTitleRow}>
              <Text style={[styles.summaryTitle, { color: colors.heading }]}>{todaySummary.scopeLabel}</Text>
              {todaySummary.avgScore !== null ? (
                <StatusPill
                  label={`${todaySummary.avgScore} ${todaySummary.trend === "up" ? "↑" : todaySummary.trend === "down" ? "↓" : "→"}`}
                  tone={todaySummary.trend === "up" ? "good" : todaySummary.trend === "down" ? "bad" : "neutral"}
                />
              ) : null}
            </View>
          </View>
          <Text style={[styles.summaryChevron, { color: colors.muted }]}>{summaryExpanded ? "▲" : "▼"}</Text>
        </Pressable>
        <Animated.View style={{ maxHeight: summaryMaxHeight, overflow: "hidden" }}>
          <View style={[styles.summaryContent, { borderColor: colors.line }]}>
            <View style={styles.summaryMetrics}>
              <MetricTile label={t("avg_score")} value={todaySummary.avgScore !== null ? String(todaySummary.avgScore) : "--"} />
              <MetricTile label={t("avg_confidence")} value={todaySummary.avgConfidence !== null ? formatPercent(todaySummary.avgConfidence) : "--"} />
              <MetricTile label={t("trips_analyzed")} value={String(todaySummary.tripCount)} />
            </View>
          </View>
        </Animated.View>
      </Card>

      <View style={[styles.hero, isWide ? styles.heroWide : null, { backgroundColor: colors.darkSurfaceDeep }]}>
        <View style={[styles.heroCopy, isWide ? styles.heroCopyWide : null]}>
          <Reveal delay={30}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroEyebrow}>{t("safe_driving")}</Text>
            </View>
          </Reveal>
          <Reveal delay={100}>
            <Text style={[styles.heroTitle, { color: colors.mist }]}>Calm visibility for every trip</Text>
          </Reveal>
          <Reveal delay={160}>
            <Text style={styles.heroText}>{t("dashboard_intro")}</Text>
          </Reveal>
          <Reveal delay={230}>
            <View style={styles.heroActionRow}>
              <View style={styles.heroActionButton}>
                <PrimaryButton label={primaryActionLabel} onPress={primaryActionHandler} />
              </View>
              <StatusPill label={tripStateLabel} tone={tripStateTone} />
            </View>
          </Reveal>
        </View>
        <View style={[styles.heroStatsGrid, isWide ? styles.heroStatsGridWide : styles.heroStatsGridStack]}>
          {[
            [t("today_score"), latestResult?.score?.toString() || latestCompletedTrip?.score?.toString() || "--"],
            [t("risk"), translateDynamic(titleCase(normalizedRiskLevel(latestResult?.risk_level ?? latestCompletedTrip?.risk_level)))],
            [t("confidence"), formatPercent(latestResult?.confidence ?? latestCompletedTrip?.confidence)],
            [t("events"), String(latestResult?.events_generated || latestResult?.events?.length || latestReview?.generated_event_count || 0)],
          ].map(([label, value], index) => (
            <Reveal key={label} delay={280 + index * 70} style={[styles.heroStat, !isWide ? styles.heroStatStack : null]}>
              <Text style={styles.heroStatLabel}>{label}</Text>
              <Text style={styles.heroStatValue}>{value}</Text>
            </Reveal>
          ))}
        </View>
      </View>

      <View style={[styles.row, isWide ? styles.rowWide : null]}>
        <Card style={isWide ? styles.flexCard : null} delay={120}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("trip_lifecycle")}</Text>
              <Text style={[styles.cardTitle, { color: colors.heading }]}>{t("active_trip_monitor")}</Text>
            </View>
            <StatusPill label={tripStateLabel} tone={tripStateTone} />
          </View>

          <View style={styles.metricStrip}>
            <MetricTile
              label={activeTrip ? t("elapsed_time") : pendingFinalizeTrip ? t("ended_at") : t("elapsed_time")}
              value={
                activeTrip
                  ? formatDurationSince(activeTrip.started_at)
                  : pendingFinalizeTrip?.ended_at
                    ? formatDayDateTime(pendingFinalizeTrip.ended_at)
                    : "00:00:00"
              }
            />
            <MetricTile label={t("samples_uploaded")} value={formatWholeNumber(uploadedBurstCount)} />
            <MetricTile label={t("samples_queued")} value={formatWholeNumber(bufferedSampleCount)} />
            <MetricTile
              label={t("sync_status")}
              value={activeTrip ? translateDynamic(titleCase(captureMode)) : pendingFinalizeTrip ? t("paused") : t("idle")}
            />
          </View>

          <View
            style={[
              styles.uploadHealth,
              shouldStackUploadHealth ? styles.uploadHealthStack : null,
              { borderColor: colors.line, backgroundColor: colors.panelRaised },
            ]}
          >
            <View style={[styles.uploadText, shouldStackUploadHealth ? styles.uploadTextStack : null]}>
              <Text style={[styles.uploadTitle, { color: colors.heading }]}>{t("current_upload_health")}</Text>
              <Text style={[styles.uploadMeta, { color: colors.muted }]}>
                {activeTrip
                  ? `${uploadedBurstCount} ${t("samples_uploaded").toLowerCase()} | ${bufferedSampleCount} ${t("samples_queued").toLowerCase()}`
                  : pendingFinalizeTrip
                    ? t("trip_ready_processing")
                    : t("start_trip_prompt")}
              </Text>
            </View>
            {activeTrip ? (
              <View style={[styles.inlineActions, shouldStackUploadHealth ? styles.inlineActionsStack : null]}>
                <View style={[styles.inlineActionSlot, shouldStackUploadHealth ? styles.inlineActionSlotStack : null]}>
                  <PrimaryButton label={t("open_trip")} onPress={onOpenDrive} variant="secondary" />
                </View>
                <View style={[styles.inlineActionSlot, shouldStackUploadHealth ? styles.inlineActionSlotStack : null]}>
                  <PrimaryButton label={t("end_trip")} onPress={endTrip} variant="danger" />
                </View>
              </View>
            ) : pendingFinalizeTrip ? (
              <PrimaryButton label={t("open_active_trip_page")} onPress={onOpenDrive} />
            ) : (
              <PrimaryButton label={t("start_trip")} onPress={onStartTrip} />
            )}
          </View>
        </Card>

        <Card style={isWide ? styles.flexCard : null} delay={200}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("previous_finalized_trip")}</Text>
              <Text style={[styles.cardTitle, { color: colors.heading }]}>{t("trip_result")}</Text>
            </View>
            <PrimaryButton label={t("open_results")} onPress={onOpenResults} variant="secondary" />
          </View>
          <View style={[styles.resultRow, !isWide ? styles.resultRowStack : null]}>
            <AnimatedScoreRing score={latestResult?.score ?? latestCompletedTrip?.score ?? null} size={152} caption={t("score_out_of_100")} />
            <View style={styles.resultSummary}>
              <Text style={[styles.cardTitle, { color: colors.heading }]}>
                {latestCompletedTrip ? translateDynamic(titleCase(normalizedRiskLevel(latestCompletedTrip.risk_level))) : t("no_finalized_trip")}
              </Text>
              <View style={styles.badgeRow}>
                <StatusPill
                  label={translateDynamic(titleCase(normalizedRiskLevel(latestResult?.risk_level ?? latestCompletedTrip?.risk_level)))}
                  tone={riskTone(latestResult?.risk_level ?? latestCompletedTrip?.risk_level)}
                />
                <StatusPill label={`${t("confidence")} ${formatPercent(latestResult?.confidence ?? latestCompletedTrip?.confidence)}`} tone="neutral" />
              </View>
              <Text style={[styles.metaCopy, { color: colors.muted }]}>
                {latestCompletedTrip
                  ? formatDayDateTime(latestCompletedTrip.processed_at || latestCompletedTrip.ended_at || latestCompletedTrip.started_at)
                  : t("finalize_trip_help")}
              </Text>
            </View>
          </View>

          {reasons.length ? (
            <>
              <Text style={[styles.subsectionTitle, { color: colors.heading }]}>{t("top_reasons")}</Text>
              {reasons.map((reason: string) => (
                <View key={reason} style={[styles.reasonChip, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
                  <Text style={[styles.reasonText, { color: colors.text }]}>{translateDynamic(reason)}</Text>
                </View>
              ))}
            </>
          ) : null}
        </Card>
      </View>

      <View style={[styles.row, isWide ? styles.rowWide : null]}>
        <Card style={isWide ? styles.flexCard : null} delay={260}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("recent_trips")}</Text>
              <Text style={[styles.cardTitle, { color: colors.heading }]}>{t("trip_history")}</Text>
            </View>
            <PrimaryButton label={t("start_trip")} onPress={onStartTrip} />
          </View>

          <View style={styles.listStack}>
            {scoredTrips.length ? (
              scoredTrips.slice(0, 4).map((trip) => (
                <Pressable key={trip.id} onPress={() => void onOpenTrip(trip.id)} style={({ pressed }) => [pressed ? styles.pressed : null]}>
                  <View style={[styles.historyRow, isCompact ? styles.historyRowCompact : null, { borderColor: colors.line, backgroundColor: colors.panelRaised }]}>
                    <View style={styles.historyText}>
                      <Text numberOfLines={1} style={[styles.historyTitle, { color: colors.heading }]}>{`TR-${trip.id.slice(0, 4).toUpperCase()}`}</Text>
                      <Text style={[styles.historyMeta, { color: colors.muted }]}>{formatDayDateTime(trip.started_at)}</Text>
                    </View>
                    <View style={[styles.historyBadges, isCompact ? styles.historyBadgesCompact : null]}>
                      <StatusPill label={`${t("today_score")} ${trip.score ?? "--"}`} tone="neutral" />
                      <StatusPill
                        label={translateDynamic(titleCase(normalizedRiskLevel(trip.risk_level)))}
                        tone={riskTone(trip.risk_level)}
                      />
                      <StatusPill label={`${t("confidence")} ${formatPercent(trip.confidence)}`} tone="neutral" />
                    </View>
                  </View>
                </Pressable>
              ))
            ) : (
              <View style={[styles.emptyCard, { borderColor: colors.line, backgroundColor: colors.panelRaised }]}>
                <Text style={[styles.historyTitle, { color: colors.heading }]}>{t("no_finalized_trips_yet")}</Text>
                <Text style={[styles.historyMeta, { color: colors.muted }]}>{t("finalized_trips_history_help")}</Text>
              </View>
            )}
          </View>
        </Card>

        <Card style={isWide ? styles.flexCard : null} delay={320}>
          <Pressable onPress={() => setEventsExpanded((prev) => !prev)} style={styles.dashEventsHeader}>
            <View style={styles.dashEventsHeaderLeft}>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("generated_events")}</Text>
              <Text style={[styles.cardTitle, { color: colors.heading }]}>{t("latest_event_summary")}</Text>
            </View>
            <Text style={[styles.summaryChevron, { color: colors.muted }]}>{eventsExpanded ? "▲" : "▼"}</Text>
          </Pressable>
          {eventsExpanded ? (
            <View style={styles.listStack}>
              {generatedEvents.length ? (
                groupEventsByType(generatedEvents).slice(0, 5).map((group) => (
                  <View key={group.key} style={[styles.eventRow, isCompact ? styles.eventRowCompact : null, { borderColor: colors.line, backgroundColor: colors.panelRaised }]}>
                    <View style={styles.historyText}>
                      <Text style={[styles.historyTitle, { color: colors.heading }]}>
                        {translateDynamic(titleCase(group.event_type))}
                      </Text>
                      <Text style={[styles.historyMeta, { color: colors.muted }]}>
                        ×{group.count} | Avg {Math.round(group.avg_value)}
                      </Text>
                    </View>
                    <StatusPill label={`×${group.count}`} tone={group.avg_value > 7 ? "bad" : group.avg_value > 4 ? "warn" : "good"} />
                  </View>
                ))
              ) : (
                <View style={[styles.emptyCard, { borderColor: colors.line, backgroundColor: colors.panelRaised }]}>
                  <Text style={[styles.historyMeta, { color: colors.muted }]}>{t("generated_events_empty")}</Text>
                </View>
              )}
            </View>
          ) : null}
        </Card>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.lg
  },
  summaryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  summaryHeaderLeft: {
    flex: 1,
    gap: spacing.xs,
  },
  summaryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  summaryTitle: {
    fontSize: type.section,
    fontWeight: "800",
    fontFamily: fontFamily.heading,
  },
  summaryChevron: {
    fontSize: type.caption,
    fontWeight: "800",
    fontFamily: fontFamily.heading,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  dashEventsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  dashEventsHeaderLeft: {
    flex: 1,
    gap: spacing.xs,
  },
  summaryContent: {
    borderTopWidth: 1,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
  },
  summaryMetrics: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  hero: {
    borderRadius: radius.xl,
    padding: spacing.xxxl,
    gap: spacing.xl,
    overflow: "hidden",
    position: "relative",
  },
  heroWide: {
    flexDirection: "row",
    alignItems: "stretch"
  },
  heroCopy: {
    gap: spacing.md
  },
  heroCopyWide: {
    flex: 1
  },
  heroBadge: {
    alignSelf: "flex-start",
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    backgroundColor: "rgba(255,255,255,0.07)"
  },
  heroEyebrow: {
    color: "#7DD3FC",
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 1.1,
    textTransform: "uppercase"
  },
  heroTitle: {
    fontSize: 42,
    lineHeight: 46,
    fontWeight: "900",
    fontFamily: fontFamily.display,
    letterSpacing: -1.2
  },
  heroText: {
    color: "#D7E7F6",
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 24,
    maxWidth: 520
  },
  heroActionRow: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap",
    alignItems: "center"
  },
  heroActionButton: {
    minWidth: 210
  },
  heroStatsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    alignContent: "flex-start"
  },
  heroStatsGridWide: {
    flex: 1
  },
  heroStatsGridStack: {
    alignSelf: "stretch"
  },
  heroStat: {
    minWidth: 150,
    flexGrow: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    borderRadius: radius.md,
    padding: spacing.md
  },
  heroStatStack: {
    width: "100%"
  },
  heroStatLabel: {
    color: "#A7BED6",
    fontSize: type.micro,
    fontFamily: fontFamily.body,
    textTransform: "uppercase",
    letterSpacing: 0.8
  },
  heroStatValue: {
    color: "#F8FBFF",
    fontSize: type.title,
    fontWeight: "800",
    fontFamily: fontFamily.display,
    marginTop: spacing.xs
  },

  row: {
    gap: spacing.lg
  },
  rowWide: {
    flexDirection: "row",
    alignItems: "stretch"
  },
  flexCard: {
    flex: 1
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
    flexWrap: "wrap"
  },
  eyebrow: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase"
  },
  cardTitle: {
    fontSize: type.title,
    fontWeight: "800",
    fontFamily: fontFamily.heading,
    marginTop: spacing.xs
  },
  metricStrip: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  uploadHealth: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: radius.md,
    padding: spacing.md,
    flexWrap: "wrap"
  },
  uploadHealthStack: {
    flexDirection: "column",
    alignItems: "stretch",
    justifyContent: "flex-start"
  },
  uploadText: {
    flex: 1,
    gap: spacing.xs,
    minWidth: 0,
    flexShrink: 1
  },
  uploadTextStack: {
    width: "100%",
    minWidth: 0
  },
  uploadTitle: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading
  },
  uploadMeta: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
    lineHeight: 20
  },
  inlineActions: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap"
  },
  inlineActionsStack: {
    flexDirection: "column",
    width: "100%",
    alignSelf: "stretch"
  },
  inlineActionSlot: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0
  },
  inlineActionSlotStack: {
    width: "100%"
  },
  resultRow: {
    flexDirection: "row",
    gap: spacing.lg,
    alignItems: "center"
  },
  resultRowStack: {
    flexDirection: "column",
    alignItems: "flex-start"
  },
  resultSummary: {
    flex: 1,
    gap: spacing.md
  },
  badgeRow: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap"
  },
  metaCopy: {
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 22
  },
  subsectionTitle: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading
  },
  reasonChip: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md
  },
  reasonText: {
    fontSize: type.body,
    fontFamily: fontFamily.body
  },
  listStack: {
    gap: spacing.sm
  },
  historyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    flexWrap: "wrap"
  },
  historyText: {
    flex: 1,
    gap: spacing.xs
  },
  historyTitle: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading
  },
  historyMeta: {
    fontSize: type.caption,
    fontFamily: fontFamily.body
  },
  emptyCard: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md
  },
  historyBadges: {
    flexDirection: "row",
    gap: spacing.xs,
    flexWrap: "wrap"
  },
  historyRowCompact: {
    flexDirection: "column",
    alignItems: "flex-start",
  },
  historyBadgesCompact: {
    width: "100%",
  },
  eventRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md
  },
  eventRowCompact: {
    flexDirection: "column",
    alignItems: "flex-start",
  },
  pressed: {
    opacity: 0.9
  }
});
