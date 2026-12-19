import React, { useEffect, useMemo, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { AnimatedScoreRing } from "../components/AnimatedScoreRing";
import { Card } from "../components/Card";
import { MetricTile } from "../components/MetricTile";
import { PrimaryButton } from "../components/PrimaryButton";
import { SkeletonCard } from "../components/SkeletonShimmer";
import { StatusPill } from "../components/StatusPill";
import { TextField } from "../components/TextField";
import { useI18n } from "../i18n";
import { formatConfidence, formatDateTime, formatPercent, normalizedRiskLevel, riskTone, titleCase } from "../lib/format";
import { cleanRoutePoints, haversineKm } from "../lib/route";
import { useApp } from "../state/AppContext";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";
import { RoutePreview } from "./TripRoutePreview";
import { groupEventsByType } from "../lib/format";
import * as api from "../lib/api";
import { downloadAdminArchive, reportDownloadError } from "../lib/download";
import type {
  DrivingEvent,
  LiveAlertMessage,
  TripRoute,
  TripRoutePoint,
  TripTelemetry,
  WeatherPayload,
} from "../types/api";

type Props = { onBack: () => void };

/**
 * Resolve the vehicle category for trip metadata.
 */
function resolveTripCategory(
  detail: unknown,
  vehicleProfile: { category?: string | null } | null,
): string | null {
  const d = (detail ?? null) as {
    breakdown?: Record<string, unknown>;
    vehicle_category?: string | null;
  } | null;
  const fromDetail =
    d?.vehicle_category ?? (d?.breakdown?.vehicle_category as string | undefined) ?? null;
  return fromDetail ?? vehicleProfile?.category ?? null;
}

/* ── Weather display helper ── */
function WeatherBadge({ weather }: { weather: WeatherPayload | null }) {
  const colors = useThemeColors();
  if (!weather?.current) return null;
  const c = weather.current;
  const parts: string[] = [];
  if (c.weather_label) parts.push(c.weather_label);
  if (c.temp_c != null) parts.push(`${Math.round(c.temp_c)}°C`);
  if (c.wind_kph != null) parts.push(`Wind ${Math.round(c.wind_kph)} km/h`);
  if (c.humidity_pct != null) parts.push(`${Math.round(c.humidity_pct)}% hum`);
  if (!parts.length) return null;
  return <StatusPill label={parts.join(" · ")} tone="neutral" />;
}

function TripFact({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  const colors = useThemeColors();
  return (
    <View style={[styles.factTile, wide && styles.factTileWide, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
      <Text style={[styles.factLabel, { color: colors.muted }]}>{label}</Text>
      <Text style={[styles.factValue, { color: colors.heading }]} numberOfLines={2}>
        {value}
      </Text>
    </View>
  );
}

export function TripDetailScreen({ onBack }: Props) {
  const colors = useThemeColors();
  const { t, translateDynamic } = useI18n();
  const { width } = useWindowDimensions();
  const {
    apiBaseUrl,
    busy,
    selectedReview,
    selectedTripDetail,
    selectedTripRoute,
    session,
    submitReview,
    vehicleProfile,
    adminDrivers,
    selectedAdminDriver,
  } = useApp();

  const [mapOpen, setMapOpen] = useState(false);
  const [eventsExpanded, setEventsExpanded] = useState(true);
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const isWide = width >= 760;
  const isNarrow = width < 520;
  const detail = selectedReview ?? selectedTripDetail;
  const tripId = detail ? ("trip_id" in detail ? detail.trip_id : detail.id) : null;
  const isAdmin = session?.user.is_admin ?? false;
  const token = session?.token.access_token ?? null;
  const cleanedRoutePoints = selectedTripRoute ? cleanRoutePoints(selectedTripRoute.points) : [];

  /* ── Resolve driver name ── */
  const driverName = useMemo(() => {
    // If admin is viewing a specific driver's detail
    if (selectedAdminDriver) return selectedAdminDriver.email;
    // Try to match user_id to adminDrivers (only on TripDetail, not ReviewTrip)
    if (detail && "user_id" in detail && detail.user_id && adminDrivers.length) {
      const match = adminDrivers.find((d) => d.id === detail!.user_id);
      if (match) return match.email;
    }
    // Fall back to session user
    return session?.user.email ?? "Driver";
  }, [selectedAdminDriver, detail, adminDrivers, session?.user.email]);

  /* ── Live-update support ── */
  const [isLive, setIsLive] = useState<boolean>(detail?.status === "active");
  const [liveTelemetry, setLiveTelemetry] = useState<TripTelemetry | null>(null);
  const [liveRoute, setLiveRoute] = useState<TripRoute | null>(null);
  const [livePollError, setLivePollError] = useState(false);
  const [weather, setWeather] = useState<WeatherPayload | null>(null);
  const [tripExporting, setTripExporting] = useState(false);

  async function handleDownloadTripData() {
    if (!tripId || !token) return;
    setTripExporting(true);
    try {
      await downloadAdminArchive(
        api.getAuthenticatedDownloadUrl(apiBaseUrl, `/admin/trips/${encodeURIComponent(tripId)}/export`),
        token,
        `drive_pulse_trip_${tripId}.zip`,
        t("download_failed"),
      );
    } catch (error) {
      reportDownloadError(t("download_failed"), error);
    } finally {
      setTripExporting(false);
    }
  }

  useEffect(() => {
    setIsLive(detail?.status === "active");
    setLiveTelemetry(null);
    setLiveRoute(null);
    setLivePollError(false);
    setWeather(null);
  }, [tripId, detail?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Live telemetry polling ── */
  useEffect(() => {
    if (!tripId || !token) return;
    const activeTripId = tripId;
    const accessToken = token;
    let active = true;
    async function poll() {
      try {
        const payload = isAdmin
          ? await api.getAdminTripTelemetry(apiBaseUrl, accessToken, activeTripId)
          : await api.getTripTelemetry(apiBaseUrl, accessToken, activeTripId);
        if (!active) return;
        setLiveTelemetry(payload);
        setLivePollError(false);
        if (payload.status !== "active") setIsLive(false);
      } catch {
        if (active) setLivePollError(true);
      }
    }
    void poll();
    const timer = setInterval(poll, 3000);
    return () => { active = false; clearInterval(timer); };
  }, [tripId, token, apiBaseUrl, isAdmin, isLive]);

  /* ── Live route polling ── */
  useEffect(() => {
    if (!tripId || !token || !isLive) return;
    const activeTripId = tripId;
    const accessToken = token;
    let active = true;
    async function poll() {
      try {
        const payload = isAdmin
          ? await api.getAdminTripRoute(apiBaseUrl, accessToken, activeTripId)
          : await api.getTripRoute(apiBaseUrl, accessToken, activeTripId);
        if (active) setLiveRoute(payload);
      } catch { /* best-effort */ }
    }
    void poll();
    const timer = setInterval(poll, 10000);
    return () => { active = false; clearInterval(timer); };
  }, [tripId, token, apiBaseUrl, isAdmin, isLive]);

  /* ── Fetch weather from the first GPS point (runs once per trip) ── */
  const weatherFetchedTripRef = useRef<string | null>(null);
  useEffect(() => {
    if (!tripId || !token) return;
    if (weatherFetchedTripRef.current === tripId) return;
    const pts = selectedTripRoute?.points;
    const first = pts?.find((p) => p.lat != null && p.lon != null);
    if (!first || first.lat == null || first.lon == null) return;
    weatherFetchedTripRef.current = tripId;
    const lat = first.lat;
    const lon = first.lon;
    let active = true;
    async function load() {
      try {
        const payload = await api.getWeather(apiBaseUrl, token!, lat, lon);
        if (active) setWeather(payload);
      } catch { /* weather is decorative */ }
    }
    void load();
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, selectedTripRoute?.points?.length]);

  /* ── Derived data ── */
  const displayRoute = liveRoute ?? selectedTripRoute;
  const routePoints = displayRoute ? cleanRoutePoints(displayRoute.points) : [];
  const liveAlerts: LiveAlertMessage[] = liveTelemetry?.recent_alerts ?? [];
  const liveCurrentPoint =
    liveTelemetry?.latest?.lat != null && liveTelemetry.latest.lon != null
      ? { lat: liveTelemetry.latest.lat, lon: liveTelemetry.latest.lon }
      : null;
  const liveMapPoints = useMemo<TripRoutePoint[]>(() => {
    const latest = liveTelemetry?.latest;
    if (!liveCurrentPoint) return routePoints;
    const latestPoint: TripRoutePoint = {
      ts: latest?.ts ?? new Date().toISOString(),
      ...liveCurrentPoint,
      speed_mps: latest?.speed_mps ?? null,
      accuracy_m: latest?.accuracy_m ?? null,
    };
    const last = routePoints[routePoints.length - 1];
    if (!last || last.lat !== latestPoint.lat || last.lon !== latestPoint.lon) {
      return [...routePoints, latestPoint];
    }
    return routePoints.length ? routePoints : [latestPoint];
  }, [liveCurrentPoint, liveTelemetry?.latest?.speed_mps, liveTelemetry?.latest?.ts, routePoints]);
  const liveMapEvents = useMemo<DrivingEvent[]>(
    () =>
      liveAlerts
        .filter((a) => a.type === "event_alert" || a.type === "accident_alert")
        .map((alert, index) => {
          const event = alert.event;
          return {
            id: -(index + 1),
            trip_id: tripId ?? "",
            event_type: event?.event_type ?? "potential_accident",
            value: event?.value ?? alert.max_accel_mps2 ?? 0,
            occurred_at: event?.occurred_at ?? alert.occurred_at ?? alert.sent_at ?? null,
            lat: event?.lat ?? alert.lat ?? null,
            lon: event?.lon ?? alert.lon ?? null,
            created_at: alert.sent_at ?? new Date().toISOString(),
          };
        }),
    [liveAlerts, tripId],
  );

  /* ── Loading / empty states ── */
  if (!detail) {
    if (busy) {
      return (
        <View style={styles.root}>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
        </View>
      );
    }
    return (
      <Card>
        <Text style={[styles.sectionTitle, { color: colors.heading }]}>{t("trip_details")}</Text>
        <Text style={[styles.meta, { color: colors.muted }]}>{t("choose_trip_details")}</Text>
        <PrimaryButton label={t("back_to_history")} onPress={onBack} variant="secondary" />
      </Card>
    );
  }

  const processedAt = detail.processed_at ?? ("ended_at" in detail ? detail.ended_at : null);
  const startedAt = "started_at" in detail ? (detail as { started_at?: string }).started_at : null;
  const endedAt = "ended_at" in detail ? (detail as { ended_at?: string | null }).ended_at : null;
  const score = detail.score ?? null;
  const scoreTitle =
    typeof score !== "number"
      ? t("results_no_score_title")
      : score >= 80
        ? t("results_steady_title")
        : score >= 55
          ? t("results_mixed_title")
          : t("results_attention_title");
  const scoreExplanation =
    typeof score !== "number"
      ? t("results_no_score_help")
      : score >= 80
        ? t("results_steady_help")
        : score >= 55
          ? t("results_mixed_help")
          : t("results_attention_help");
  const tripCode = `TR-${tripId!.slice(0, 4).toUpperCase()}`;
  const speedKmh =
    liveTelemetry?.latest?.speed_mps != null
      ? `${Math.max(0, Math.round(liveTelemetry.latest.speed_mps * 3.6))} km/h`
      : "--";
  const liveScore = liveTelemetry?.live_score?.score;
  const liveRisk = liveTelemetry?.live_score?.risk_level;
  const category = resolveTripCategory(detail, vehicleProfile);

  return (
    <View style={styles.root}>
      {/* ─── Live strip (admin watching active trip) ─── */}
      {isLive && liveTelemetry ? (
        <Card style={styles.liveCard}>
          <View style={styles.liveHeader}>
            <View style={styles.liveHeaderCopy}>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("live_telemetry")}</Text>
              <Text style={[styles.sectionTitle, { color: colors.heading }]}>
                {t("trip_in_progress")}
              </Text>
            </View>
            <View style={styles.liveBadges}>
              <StatusPill label={livePollError ? t("connection_stale") : t("live")} tone={livePollError ? "warn" : "good"} />
              <StatusPill
                label={`${liveScore !== undefined ? liveScore : "--"} · ${translateDynamic(liveRisk ?? "unknown")}`}
                tone={liveRisk === "low" ? "good" : liveRisk === "medium" ? "warn" : "bad"}
              />
            </View>
          </View>
          <View style={styles.liveMapPanel}>
              <View style={styles.liveMapHeader}>
                <View>
                  <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("map_and_route")}</Text>
                  <Text style={[styles.liveMapTitle, { color: colors.heading }]}>Trip location</Text>
                </View>
                <StatusPill label={liveCurrentPoint ? "GPS live" : "Waiting for GPS"} tone={liveCurrentPoint ? "good" : "warn"} />
              </View>
              {liveMapPoints.length ? (
                <RoutePreview
                  points={liveMapPoints}
                  events={liveMapEvents}
                  height={isWide ? 300 : 240}
                  showLegend
                  currentPoint={liveCurrentPoint}
                />
              ) : (
                <View style={[styles.liveMapEmpty, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
                  <Text style={[styles.meta, { color: colors.muted }]}>
                    Waiting for the first GPS fix.
                  </Text>
                </View>
              )}
          </View>
          <View style={[styles.metricsRow, !isWide ? styles.metricsStack : null]}>
            <MetricTile label={t("current_speed")} value={speedKmh} />
            <MetricTile label={t("samples_uploaded")} value={String(liveTelemetry.samples_uploaded)} />
            <MetricTile label={t("events")} value={String(liveTelemetry.event_total)} />
          </View>
          {Object.keys(liveTelemetry.event_counts).length > 0 ? (
            <View style={styles.liveCounters}>
              {Object.entries(liveTelemetry.event_counts).map(([eventType, count]) => (
                <StatusPill key={eventType} label={`${titleCase(eventType.replace(/_/g, " "))} ×${count}`} tone="warn" />
              ))}
            </View>
          ) : null}
          {liveAlerts.length > 0 ? (
            <View style={styles.liveAlertList}>
              {liveAlerts.slice(-3).reverse().map((alert, index) => (
                <View key={`${alert.sent_at}-${index}`} style={[styles.liveAlertRow, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
                  <View style={[styles.liveAlertDot, { backgroundColor: colors.highRisk }]} />
                  <Text style={[styles.liveAlertText, { color: colors.heading }]} numberOfLines={1}>
                    {titleCase((alert.event?.event_type ?? "alert").replace(/_/g, " "))}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </Card>
      ) : null}

      <Card style={styles.tripHero}>
        <View style={styles.heroHeader}>
          <View style={styles.heroHeaderCopy}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("trip_details")}</Text>
            <Text style={[styles.tripCode, { color: colors.heading }]}>{tripCode}</Text>
            <Text style={[styles.meta, { color: colors.muted }]}>
              {startedAt ? formatDateTime(startedAt) : "--"}
            </Text>
          </View>
          <Pressable
            onPress={onBack}
            style={[styles.backButton, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
            accessibilityRole="button"
          >
            <Text style={[styles.backButtonText, { color: colors.heading }]}>‹  {t("back_to_history")}</Text>
          </Pressable>
        </View>

        <View style={[styles.scoreHero, isWide && styles.scoreHeroWide, isNarrow && styles.scoreHeroNarrow]}>
          <View style={styles.scoreRingWrap}>
            <AnimatedScoreRing score={score} size={isNarrow ? 144 : 164} caption={t("score_out_of_100")} />
          </View>
          <View style={styles.scoreCopy}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("results_quick_read")}</Text>
            <Text style={[styles.scoreHeading, { color: colors.heading }]}>{scoreTitle}</Text>
            <Text style={[styles.scoreExplanation, { color: colors.text }]}>{scoreExplanation}</Text>
            <View style={styles.badgeRow}>
              <StatusPill
                label={translateDynamic(titleCase(normalizedRiskLevel(detail.risk_level)))}
                tone={riskTone(detail.risk_level)}
              />
              {detail.events.length > 0 ? (
                <StatusPill label={`${detail.events.length} ${t("events")}`} tone="neutral" />
              ) : null}
              {isLive ? <StatusPill label={t("active_trip")} tone="good" /> : null}
            </View>
          </View>
        </View>

        <View style={[styles.factGrid, isWide && styles.factGridWide, isNarrow && styles.factGridNarrow]}>
          <TripFact wide={isWide} label={t("started")} value={startedAt ? formatDateTime(startedAt) : "--"} />
          <TripFact wide={isWide} label={t("ended")} value={endedAt ? formatDateTime(endedAt) : isLive ? t("active_trip") : "--"} />
          {category ? <TripFact wide={isWide} label={t("trip_vehicle")} value={titleCase(category.replace(/_/g, " "))} /> : null}
          {isAdmin ? <TripFact wide={isWide} label={t("trip_driver")} value={driverName} /> : null}
        </View>

        {weather ? (
          <View style={[styles.weatherRow, { borderTopColor: colors.line }]}>
            <WeatherBadge weather={weather} />
            <Text style={[styles.weatherContextText, { color: colors.muted }]}>
              {t("weather_at_trip_start")}
              {weather.source
                ? ` · ${t("weather_provider", { source: titleCase(weather.source) })}`
                : ""}
              {weather.stale ? ` · ${t("stale_weather")}` : ""}
            </Text>
          </View>
        ) : null}

        {isAdmin ? (
          <View style={[styles.adminMetrics, { borderTopColor: colors.line }]}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("trip_review_detail")}</Text>
            <PrimaryButton
              label={t("download_trip_data")}
              onPress={() => void handleDownloadTripData()}
              loading={tripExporting}
              disabled={tripExporting}
              variant="secondary"
            />
            <View style={[styles.metricsRow, !isWide && styles.metricsStack]}>
              <MetricTile label={t("probability")} value={formatPercent(detail.risk_probability)} />
              <MetricTile label={t("confidence")} value={formatConfidence(detail.confidence)} />
              <MetricTile label={t("processed")} value={processedAt ? formatDateTime(processedAt) : "--"} />
            </View>
          </View>
        ) : null}
      </Card>

      <Card style={styles.sectionCard}>
        <Pressable
          onPress={() => setEventsExpanded((previous) => !previous)}
          style={styles.sectionHeader}
          accessibilityRole="button"
          accessibilityState={{ expanded: eventsExpanded }}
        >
          <View style={styles.sectionHeaderCopy}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("generated_events")}</Text>
            <Text style={[styles.sectionTitle, { color: colors.heading }]}>
              {detail.events.length ? `${detail.events.length} ${t("events")}` : t("generated_events_empty")}
            </Text>
          </View>
          <Text style={[styles.sectionToggle, { color: colors.accentStrong }]}>
            {eventsExpanded ? "−" : "+"}
          </Text>
        </Pressable>
        {eventsExpanded && detail.events.length ? (
          <View style={styles.eventsList}>
            {groupEventsByType(detail.events).map((group) => (
              <View key={group.key} style={[styles.eventRow, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
                <View style={[styles.eventAccent, { backgroundColor: group.avg_value > 7 ? colors.danger : group.avg_value > 4 ? colors.caution : colors.lowRisk }]} />
                <View style={styles.eventTextCol}>
                  <Text style={[styles.eventTitle, { color: colors.heading }]}>
                    {translateDynamic(titleCase(group.event_type))}
                  </Text>
                  <Text style={[styles.meta, { color: colors.muted }]}>
                    {`${group.count} ${t("events")} · Avg ${Math.round(group.avg_value)} · Peak ${Math.round(group.max_value)}`}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : eventsExpanded ? (
          <View style={[styles.emptyEvents, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
            <Text style={[styles.emptyEventsTitle, { color: colors.heading }]}>{t("no_events_for_trip")}</Text>
            <Text style={[styles.meta, { color: colors.muted }]}>{t("results_no_signals")}</Text>
          </View>
        ) : null}
      </Card>

      {displayRoute?.points.length && !isLive ? (
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderCopy}>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("map_and_route")}</Text>
              <Text style={[styles.sectionTitle, { color: colors.heading }]}>
                {displayRoute === liveRoute ? t("live_route") : t("trip_history")}
              </Text>
            </View>
            <Pressable
              onPress={() => setMapOpen(true)}
              style={[styles.mapButton, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
              accessibilityRole="button"
            >
              <Text style={[styles.mapButtonText, { color: colors.heading }]}>{t("open_full_map")}</Text>
            </Pressable>
          </View>
          <View style={styles.routeSection}>
            <RoutePreview
              points={displayRoute.points}
              snappedPoints={displayRoute.snapped_points ?? []}
              events={detail.events}
            />
            <View style={[styles.metricsRow, !isWide && styles.metricsStack]}>
              <MetricTile label={t("gps_points")} value={displayRoute.point_count.toString()} />
              <MetricTile label={t("distance_km")} value={formatDistanceKm(routePoints)} />
              <MetricTile label={t("average_speed")} value={formatAverageSpeedKph(routePoints)} />
            </View>
            <View style={[styles.routeMetaRow, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
              <Text style={[styles.routeMetaText, { color: colors.text }]}>
                {`${t("started")}: ${formatDateTime(routePoints[0]?.ts || displayRoute.points[0]?.ts)}`}
              </Text>
              <Text style={[styles.routeMetaText, { color: colors.text }]}>
                {`${t("ended")}: ${formatDateTime(routePoints[routePoints.length - 1]?.ts || displayRoute.points[displayRoute.points.length - 1]?.ts)}`}
              </Text>
            </View>
          </View>
        </Card>
      ) : null}

      {isAdmin && ("rule_score" in detail || "predicted_label" in detail) ? (
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeaderCopy}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("admin_review_context")}</Text>
            <Text style={[styles.sectionTitle, { color: colors.heading }]}>{t("trip_review_detail")}</Text>
          </View>
          <View style={[styles.metricsRow, !isWide && styles.metricsStack]}>
            <MetricTile label={t("rule_score")} value={"rule_score" in detail ? detail.rule_score?.toString() || "--" : "--"} />
            <MetricTile label={t("predicted_label")} value={"predicted_label" in detail ? detail.predicted_label?.toString() || "--" : "--"} />
            <MetricTile label={t("model_influence")} value={formatPercent(detail.ml_blend_weight)} />
            <MetricTile label={t("events_label")} value={detail.events.length.toString()} />
          </View>
          {selectedReview ? (
            <View style={[styles.reviewContext, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
              <View style={styles.reviewContextCopy}>
                <Text style={[styles.eventTitle, { color: colors.heading }]}>{t("admin_review_context")}</Text>
                <Text style={[styles.meta, { color: colors.muted }]}>{t("admin_review_context_help")}</Text>
              </View>
              <View style={[styles.metricsRow, !isWide && styles.metricsStack]}>
                <MetricTile label={t("admin_model_version")} value={detail.model_version ?? "--"} />
                <MetricTile label={t("admin_feature_version")} value={detail.feature_version ?? "--"} />
                <MetricTile
                  label={t("admin_reviewed_label")}
                  value={detail.reviewed_label === 0 ? t("mark_safe") : detail.reviewed_label === 1 ? t("mark_risky") : "--"}
                />
              </View>
              {typeof detail.review_disagrees_with_prediction === "boolean" ? (
                <StatusPill
                  label={detail.review_disagrees_with_prediction ? t("admin_review_differs") : t("admin_review_agrees")}
                  tone={detail.review_disagrees_with_prediction ? "warn" : "good"}
                />
              ) : (
                <StatusPill label={t("admin_review_pending")} tone="neutral" />
              )}
              {selectedReview.score_feedback_category || selectedReview.score_feedback_notes ? (
                <View style={styles.driverFeedback}>
                  <Text style={[styles.eventTitle, { color: colors.heading }]}>{t("driver_score_feedback")}</Text>
                  {selectedReview.score_feedback_category ? (
                    <StatusPill
                      label={
                        selectedReview.score_feedback_category === "score_inaccurate"
                          ? t("score_feedback_score_inaccurate")
                          : selectedReview.score_feedback_category === "event_inaccurate"
                            ? t("score_feedback_event_inaccurate")
                            : selectedReview.score_feedback_category === "missing_context"
                              ? t("score_feedback_missing_context")
                              : t("score_feedback_other")
                      }
                      tone="warn"
                    />
                  ) : null}
                  {selectedReview.score_feedback_notes ? (
                    <Text style={[styles.meta, { color: colors.text }]}>{selectedReview.score_feedback_notes}</Text>
                  ) : null}
                  {selectedReview.score_feedback_submitted_at ? (
                    <Text style={[styles.meta, { color: colors.muted }]}>
                      {formatDateTime(selectedReview.score_feedback_submitted_at)}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : null}
          {selectedReview && !reviewSubmitted ? (
            <View style={styles.reviewSection}>
              <TextField
                label={t("review_notes")}
                value={reviewNotes}
                onChangeText={setReviewNotes}
                placeholder={t("review_notes_placeholder")}
                multiline
                autoCapitalize="sentences"
              />
              <View style={styles.reviewActions}>
                <View style={styles.reviewActionButton}>
                  <PrimaryButton
                    label={t("mark_safe")}
                    onPress={async () => { await submitReview(0, reviewNotes); setReviewSubmitted(true); }}
                    loading={busy}
                    variant="secondary"
                  />
                </View>
                <View style={styles.reviewActionButton}>
                  <PrimaryButton
                    label={t("mark_risky")}
                    onPress={async () => { await submitReview(1, reviewNotes); setReviewSubmitted(true); }}
                    loading={busy}
                  />
                </View>
              </View>
              <PrimaryButton
                label={t("clear_label")}
                onPress={async () => { await submitReview(null, reviewNotes); setReviewSubmitted(true); }}
                loading={busy}
                variant="danger"
              />
            </View>
          ) : selectedReview && reviewSubmitted ? (
            <StatusPill label="Review submitted" tone="good" />
          ) : null}
        </Card>
      ) : null}

      {/* ─── Fullscreen map modal ─── */}
      <Modal visible={mapOpen} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setMapOpen(false)}>
        <View style={[styles.fullscreenMapShell, { backgroundColor: colors.canvas }]}>
          <View style={[styles.fullscreenHeader, { backgroundColor: colors.panel, borderColor: colors.line }]}>
            <View style={styles.fullscreenCopy}>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>Historical route</Text>
              <Text style={[styles.sectionTitle, { color: colors.heading }]}>Full screen map</Text>
            </View>
            <Pressable onPress={() => setMapOpen(false)} style={[styles.closeButton, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
              <Text style={[styles.closeButtonText, { color: colors.heading }]}>Close</Text>
            </Pressable>
          </View>
          {displayRoute?.points.length ? (
            <View style={styles.fullscreenMapCard}>
              <RoutePreview
                points={displayRoute.points}
                snappedPoints={displayRoute.snapped_points ?? []}
                events={detail.events}
                height={Math.max(420, width * 1.2)}
                showLegend={false}
              />
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

/* ── Helpers ── */

function formatDistanceKm(points: TripRoutePoint[]) {
  if (points.length < 2) return "--";
  let d = 0;
  for (let i = 1; i < points.length; i++) d += haversineKm(points[i - 1], points[i]);
  return `${d.toFixed(d >= 10 ? 1 : 2)} km`;
}

function formatAverageSpeedKph(points: TripRoutePoint[]) {
  const speeds = points.filter((p) => typeof p.speed_mps === "number").map((p) => Number(p.speed_mps) * 3.6);
  if (!speeds.length) return "--";
  return `${Math.round(speeds.reduce((s, v) => s + v, 0) / speeds.length)} km/h`;
}

/* ── Styles ── */

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  tripHero: { gap: spacing.lg },
  heroHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
    flexWrap: "wrap",
  },
  heroHeaderCopy: { flex: 1, minWidth: 180, gap: 3 },
  eyebrow: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  tripCode: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "900",
    fontFamily: fontFamily.heading,
    letterSpacing: -0.6,
  },
  backButton: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  backButtonText: { fontSize: type.caption, fontWeight: "700", fontFamily: fontFamily.heading },
  scoreHero: { gap: spacing.lg, alignItems: "stretch", paddingVertical: spacing.sm },
  scoreHeroWide: { flexDirection: "row", alignItems: "center" },
  scoreHeroNarrow: { gap: spacing.md },
  scoreRingWrap: { alignItems: "center", justifyContent: "center" },
  scoreCopy: { flex: 1, minWidth: 0, gap: spacing.sm, alignItems: "flex-start" },
  scoreHeading: { fontSize: type.title, lineHeight: 28, fontWeight: "900", fontFamily: fontFamily.heading },
  scoreExplanation: { fontSize: type.body, lineHeight: 23, fontFamily: fontFamily.body },
  factGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  factGridWide: { gap: spacing.md },
  factGridNarrow: { gap: spacing.sm },
  factTile: {
    flexGrow: 1,
    flexBasis: "46%",
    minWidth: 138,
    minHeight: 76,
    justifyContent: "center",
    gap: spacing.xs,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  factTileWide: { flexBasis: "22%", minWidth: 150 },
  factLabel: {
    fontSize: type.micro,
    fontFamily: fontFamily.heading,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  factValue: { fontSize: type.caption, lineHeight: 18, fontWeight: "700", fontFamily: fontFamily.heading },
  weatherRow: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.sm,
  },
  weatherContextText: { fontSize: type.caption, fontFamily: fontFamily.body, lineHeight: 18 },
  adminMetrics: { borderTopWidth: 1, paddingTop: spacing.md, gap: spacing.sm },
  sectionCard: { gap: spacing.md },
  sectionTitle: {
    fontSize: type.section,
    fontWeight: "800",
    fontFamily: fontFamily.heading,
  },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  metricsRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  metricsStack: { flexDirection: "column" },
  meta: { fontSize: type.body, fontFamily: fontFamily.body, lineHeight: 21 },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  sectionHeaderCopy: { flex: 1, gap: spacing.xs },
  sectionToggle: {
    width: 40,
    height: 40,
    textAlign: "center",
    textAlignVertical: "center",
    fontSize: 28,
    fontWeight: "500",
  },
  eventsList: { gap: spacing.sm },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  eventAccent: { width: 4, height: 34, borderRadius: 2 },
  eventTextCol: { flex: 1, gap: spacing.xs },
  eventTitle: { fontSize: type.body, fontWeight: "700", fontFamily: fontFamily.heading },
  emptyEvents: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  emptyEventsTitle: { fontSize: type.body, fontWeight: "700", fontFamily: fontFamily.heading },
  routeSection: { gap: spacing.md },
  mapButton: {
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  mapButtonText: { fontSize: type.caption, fontWeight: "700", fontFamily: fontFamily.heading },
  routeMetaRow: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  routeMetaText: { fontSize: type.caption, fontFamily: fontFamily.body, lineHeight: 18 },
  fullscreenMapShell: { flex: 1, padding: spacing.md, gap: spacing.md },
  fullscreenHeader: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  fullscreenCopy: { flex: 1, gap: spacing.xs },
  fullscreenMapCard: { flex: 1 },
  closeButton: {
    minHeight: 44,
    minWidth: 92,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonText: { fontSize: type.body, fontWeight: "700", fontFamily: fontFamily.heading },
  reviewSection: {
    marginTop: spacing.md,
    gap: spacing.md,
    borderTopWidth: 1,
    paddingTop: spacing.md,
  },
  reviewContext: {
    marginTop: spacing.md,
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  reviewContextCopy: {
    gap: spacing.xs,
  },
  driverFeedback: {
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(143,168,191,0.22)",
  },
  reviewActions: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  reviewActionButton: { flex: 1, minWidth: 140 },
  liveCard: { borderWidth: 1, borderColor: "rgba(125, 211, 252, 0.35)" },
  liveHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
    flexWrap: "wrap",
  },
  liveHeaderCopy: { flex: 1, gap: spacing.xs },
  liveMapPanel: { flex: 1, minWidth: 300, gap: spacing.sm },
  liveMapHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  liveMapTitle: { fontSize: type.body, fontWeight: "800", fontFamily: fontFamily.heading },
  liveMapEmpty: {
    minHeight: 180,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    justifyContent: "center",
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
    flexWrap: "wrap",
  },
  cardHeaderCopy: { flex: 1, gap: spacing.xs },
  liveBadges: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  liveCounters: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.md },
  liveAlertList: { gap: spacing.sm, marginTop: spacing.md },
  liveAlertRow: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  liveAlertDot: { width: 8, height: 8, borderRadius: 4 },
  liveAlertText: {
    flex: 1,
    fontSize: type.caption,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
  },
});
