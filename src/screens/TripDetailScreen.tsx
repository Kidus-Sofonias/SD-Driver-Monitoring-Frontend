import React, { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { AnimatedScoreRing } from "../components/AnimatedScoreRing";
import { Card } from "../components/Card";
import { MetricTile } from "../components/MetricTile";
import { PrimaryButton } from "../components/PrimaryButton";
import { SkeletonCard } from "../components/SkeletonShimmer";
import { StatusPill } from "../components/StatusPill";
import { TextField } from "../components/TextField";
import { ReplayTimeline } from "../components/ReplayTimeline";
import { Vehicle3DView } from "../components/Vehicle3DView";
import { useI18n } from "../i18n";
import { formatConfidence, formatDateTime, formatPercent, titleCase } from "../lib/format";
import { cleanRoutePoints, haversineKm } from "../lib/route";
import { useApp } from "../state/AppContext";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";
import { RoutePreview } from "./TripRoutePreview";
import { groupEventsByType } from "../lib/format";
import * as api from "../lib/api";
import type { DrivingEvent, LiveAlertMessage, TripRoute, TripRoutePoint, TripSample, TripTelemetry } from "../types/api";

type Props = {
  onBack: () => void;
};

/**
 * Resolve the vehicle class for a trip's 3D replay. Trips recorded before
 * vehicle-aware finalization carry no category (and the field only lives in
 * `breakdown` on older payloads), so fall back to the driver's current
 * vehicle profile — the seeded demo drivers always have one.
 */
function resolveTripCategory(
  detail: unknown,
  vehicleProfile: { category?: string | null } | null
): string | null {
  const d = (detail ?? null) as { breakdown?: Record<string, unknown>; vehicle_category?: string | null } | null;
  const fromDetail = d?.vehicle_category ?? (d?.breakdown?.vehicle_category as string | undefined) ?? null;
  return fromDetail ?? vehicleProfile?.category ?? null;
}

export function TripDetailScreen({ onBack }: Props) {
  const colors = useThemeColors();
  const { t, translateDynamic } = useI18n();
  const { width } = useWindowDimensions();
  const { apiBaseUrl, busy, selectedReview, selectedTripDetail, selectedTripRoute, session, submitReview, vehicleProfile } = useApp();
  const [mapOpen, setMapOpen] = useState(false);
  const [eventsExpanded, setEventsExpanded] = useState(true);
  const [reviewNotes, setReviewNotes] = useState("");
  const [reviewSubmitted, setReviewSubmitted] = useState(false);
  const isWide = width >= 980;
  const detail = selectedReview ?? selectedTripDetail;
  const tripId = detail ? ("trip_id" in detail ? detail.trip_id : detail.id) : null;
  const isAdmin = session?.user.is_admin ?? false;
  const token = session?.token.access_token ?? null;
  const cleanedRoutePoints = selectedTripRoute ? cleanRoutePoints(selectedTripRoute.points) : [];

  // Live-update support: when the opened trip is still active (e.g. an admin
  // inspecting a live fleet trip), poll telemetry + route so speed, samples,
  // event counts and the provisional score keep moving instead of showing a
  // static snapshot. Stops automatically once the trip is no longer active.
  const [isLive, setIsLive] = useState<boolean>(detail?.status === "active");
  const [liveTelemetry, setLiveTelemetry] = useState<TripTelemetry | null>(null);
  const [liveRoute, setLiveRoute] = useState<TripRoute | null>(null);
  // Phase 7 replay: raw sensor timeline loaded once per trip.
  const [replaySamples, setReplaySamples] = useState<TripSample[]>([]);
  const [replayPoint, setReplayPoint] = useState<{ lat: number; lon: number } | null>(null);
  const [replayLoading, setReplayLoading] = useState(false);
  const [livePollError, setLivePollError] = useState(false);
  const [admin3dOpen, setAdmin3dOpen] = useState(false);
  const [replay3dOpen, setReplay3dOpen] = useState(false);

  useEffect(() => {
    setIsLive(detail?.status === "active");
    setLiveTelemetry(null);
    setLiveRoute(null);
    setReplaySamples([]);
    setLivePollError(false);
  }, [tripId, detail?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load the raw sensor timeline once per trip (replay source).
  useEffect(() => {
    if (!tripId || !token) {
      return;
    }
    const activeTripId: string = tripId;
    const accessToken: string = token;
    let active = true;
    setReplayLoading(true);
    async function load() {
      try {
        const payload = isAdmin
          ? await api.getAdminTripSamples(apiBaseUrl, accessToken, activeTripId)
          : await api.getTripSamples(apiBaseUrl, accessToken, activeTripId);
        if (active) {
          setReplaySamples(payload.samples ?? []);
        }
      } catch {
        // Replay is best-effort; the screen works without it.
      } finally {
        if (active) {
          setReplayLoading(false);
        }
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [tripId, token, apiBaseUrl, isAdmin]);

  useEffect(() => {
    if (!tripId || !token) {
      return;
    }
    const activeTripId: string = tripId;
    const accessToken: string = token;
    let active = true;
    async function poll() {
      try {
        const payload = isAdmin
          ? await api.getAdminTripTelemetry(apiBaseUrl, accessToken, activeTripId)
          : await api.getTripTelemetry(apiBaseUrl, accessToken, activeTripId);
        if (!active) {
          return;
        }
        setLiveTelemetry(payload);
        setLivePollError(false);
        if (payload.status !== "active") {
          setIsLive(false);
        }
      } catch {
        // Keep the last good payload and expose that it may be stale.
        if (active) {
          setLivePollError(true);
        }
      }
    }
    void poll();
    const timer = setInterval(poll, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [tripId, token, apiBaseUrl, isAdmin, isLive]);

  useEffect(() => {
    if (!tripId || !token || !isLive) {
      return;
    }
    const activeTripId: string = tripId;
    const accessToken: string = token;
    let active = true;
    async function poll() {
      try {
        const payload = isAdmin
          ? await api.getAdminTripRoute(apiBaseUrl, accessToken, activeTripId)
          : await api.getTripRoute(apiBaseUrl, accessToken, activeTripId);
        if (active) {
          setLiveRoute(payload);
        }
      } catch {
        // Route history is best-effort.
      }
    }
    void poll();
    const timer = setInterval(poll, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [tripId, token, apiBaseUrl, isAdmin, isLive]);

  const displayRoute = liveRoute ?? selectedTripRoute;
  const routePoints = displayRoute ? cleanRoutePoints(displayRoute.points) : [];
  const liveAlerts: LiveAlertMessage[] = liveTelemetry?.recent_alerts ?? [];
  const liveCurrentPoint =
    liveTelemetry?.latest?.lat != null && liveTelemetry.latest.lon != null
      ? { lat: liveTelemetry.latest.lat, lon: liveTelemetry.latest.lon }
      : null;
  const liveMapPoints = useMemo<TripRoutePoint[]>(() => {
    const latest = liveTelemetry?.latest;
    if (!liveCurrentPoint) {
      return routePoints;
    }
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
        .filter((alert) => alert.type === "event_alert" || alert.type === "accident_alert")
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
    [liveAlerts, tripId]
  );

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

  const speedKmh = liveTelemetry?.latest?.speed_mps != null
    ? `${Math.max(0, Math.round(liveTelemetry.latest.speed_mps * 3.6))} km/h`
    : "--";
  const liveScore = liveTelemetry?.live_score?.score;
  const liveRisk = liveTelemetry?.live_score?.risk_level;

  return (
    <View style={styles.root}>
      {/* Live strip — only while the trip is still active (admin fleet -> detail). */}
      {isLive && liveTelemetry ? (
        <Card style={styles.liveCard}>
          <View style={styles.liveHeader}>
            <View style={styles.liveHeaderCopy}>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("live_telemetry")}</Text>
              <Text style={[styles.sectionTitle, { color: colors.heading }]}>{t("trip_in_progress")}</Text>
            </View>
            <View style={styles.liveBadges}>
              <StatusPill label={livePollError ? t("connection_stale") : t("live")} tone={livePollError ? "warn" : "good"} />
              <StatusPill
                label={`${liveScore !== undefined ? liveScore : "--"} · ${translateDynamic(liveRisk ?? "unknown")}`}
                tone={liveRisk === "low" ? "good" : liveRisk === "medium" ? "warn" : "bad"}
              />
            </View>
          </View>
          <View style={[styles.liveMapRow, isWide && isAdmin ? styles.liveMapRowWide : null]}>
            {/* Live 3D vehicle (admin watching a fleet trip). */}
            <View style={styles.liveVehicleStage}>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("trip_replay")}</Text>
              <Vehicle3DView
                category={liveTelemetry.vehicle_category ?? null}
                speedMps={liveTelemetry.latest?.speed_mps}
                longitudinalAccel={liveTelemetry.latest?.longitudinal_accel_mps2}
                lateralAccel={liveTelemetry.latest?.lateral_accel_mps2}
                verticalAccel={liveTelemetry.latest?.vertical_accel_mps2}
                width={isWide ? 420 : 320}
                showHud
              />
              {isAdmin ? (
                <Pressable
                  onPress={() => setAdmin3dOpen(true)}
                  style={[styles.view3dButton, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
                  accessibilityRole="button"
                  accessibilityLabel="Open interactive 3D viewer"
                >
                  <Text style={[styles.view3dButtonText, { color: colors.heading }]}>Open interactive 3D</Text>
                </Pressable>
              ) : null}
            </View>
            <View style={styles.liveMapPanel}>
              <View style={styles.liveMapHeader}>
                <View>
                  <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("map_and_route")}</Text>
                  <Text style={[styles.liveMapTitle, { color: colors.heading }]}>Vehicle location</Text>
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
                  <Text style={[styles.meta, { color: colors.muted }]}>Waiting for the first GPS fix. The 3D view remains available.</Text>
                </View>
              )}
            </View>
          </View>
          <View style={[styles.metricsRow, !isWide ? styles.metricsStack : null]}>
            <MetricTile label={t("current_speed")} value={speedKmh} />
            <MetricTile label={t("samples_uploaded")} value={String(liveTelemetry.samples_uploaded)} />
            <MetricTile label={t("events")} value={String(liveTelemetry.event_total)} />
          </View>
          {Object.keys(liveTelemetry.event_counts).length > 0 ? (
            <View style={styles.liveCounters}>
              {Object.entries(liveTelemetry.event_counts).map(([eventType, count]) => (
                <StatusPill
                  key={eventType}
                  label={`${titleCase(eventType.replace(/_/g, " "))} ×${count}`}
                  tone="warn"
                />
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

      {isAdmin && isLive && liveTelemetry ? (
        <Modal visible={admin3dOpen} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setAdmin3dOpen(false)}>
          <View style={[styles.admin3dShell, { backgroundColor: colors.canvas }]}>
            <View style={[styles.admin3dHeader, { backgroundColor: colors.panel, borderColor: colors.line }]}>
              <View>
                <Text style={[styles.eyebrow, { color: colors.muted }]}>ADMIN VIEW</Text>
                <Text style={[styles.sectionTitle, { color: colors.heading }]}>Interactive vehicle inspection</Text>
              </View>
              <Pressable onPress={() => setAdmin3dOpen(false)} style={[styles.closeButton, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
                <Text style={[styles.closeButtonText, { color: colors.heading }]}>Close</Text>
              </Pressable>
            </View>
            <View style={styles.admin3dStage}>
              <Vehicle3DView
                category={liveTelemetry.vehicle_category ?? null}
                speedMps={liveTelemetry.latest?.speed_mps}
                longitudinalAccel={liveTelemetry.latest?.longitudinal_accel_mps2}
                lateralAccel={liveTelemetry.latest?.lateral_accel_mps2}
                verticalAccel={liveTelemetry.latest?.vertical_accel_mps2}
                width={Math.min(width - 32, 1100)}
                height={Math.min(Math.round((width - 32) * 0.62), 720)}
                showHud
                interactive
              />
            </View>
          </View>
        </Modal>
      ) : null}

      {/* Fullscreen 3D replay — YouTube-style with PiP map overlay. */}
      {replaySamples.length > 1 ? (
        <Modal visible={replay3dOpen} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setReplay3dOpen(false)}>
          <View style={[styles.fs3dShell, { backgroundColor: "#080C14" }]}>
            {/* Top bar — YouTube-style translucent controls */}
            <View style={[styles.fs3dTopBar, { backgroundColor: "rgba(8,12,20,0.85)", borderColor: "rgba(0,212,255,0.15)" }]}>
              <View style={styles.fs3dTopBarLeft}>
                <Text style={[styles.eyebrow, { color: "#00D4FF" }]}>3D REPLAY</Text>
                <Text style={[styles.sectionTitle, { color: "#E8ECF0" }]}>{`TR-${tripId!.slice(0, 4).toUpperCase()}`}</Text>
              </View>
              <View style={styles.fs3dTopBarRight}>
                {replayPoint ? (
                  <StatusPill label="GPS tracked" tone="good" />
                ) : null}
                <Pressable onPress={() => setReplay3dOpen(false)} style={[styles.fs3dCloseBtn]}>
                  <Text style={[styles.fs3dCloseText]}>✕</Text>
                </Pressable>
              </View>
            </View>

            {/* Main 3D stage — full width, YouTube aspect ratio */}
            <View style={styles.fs3dStage}>
              <Vehicle3DView
                category={resolveTripCategory(detail, vehicleProfile)}
                speedMps={replaySamples.length > 0 ? replaySamples[Math.min(replaySamples.length - 1, 0)].speed_mps ?? null : null}
                longitudinalAccel={0}
                lateralAccel={0}
                verticalAccel={0}
                width={Math.min(width, 1400)}
                height={Math.round(Math.min(width, 1400) * 0.5625)}
                showHud
              />
            </View>

            {/* ReplayTimeline drives the scrub below the 3D player */}
            <View style={styles.fs3dControls}>
              <ReplayTimeline
                samples={replaySamples}
                events={detail.events}
                category={resolveTripCategory(detail, vehicleProfile)}
                vehicleWidth={0}
                showVehicle={false}
                interactive
                onCurrentPoint={setReplayPoint}
              />
            </View>

            {/* PiP map overlay — bottom-right corner */}
            {replayPoint ? (
              <View style={styles.fs3dPipMap}>
                <View style={[styles.fs3dPipHeader, { backgroundColor: "rgba(8,12,20,0.9)", borderColor: "rgba(0,212,255,0.25)" }]}>
                  <Text style={{ fontSize: 10, fontWeight: "700", color: "#00D4FF", letterSpacing: 0.6, textTransform: "uppercase" as const }}>MAP</Text>
                </View>
                {(selectedTripRoute?.points?.length ?? 0) >= 2 ? (
                  <RoutePreview
                    points={selectedTripRoute!.points}
                    events={detail.events}
                    height={180}
                    currentPoint={replayPoint}
                  />
                ) : null}
              </View>
            ) : null}
          </View>
        </Modal>
      ) : null}

      {/* Phase 7: synchronized replay — YouTube-style 3D player with PiP map. */}
      {!isLive && replaySamples.length > 1 ? (
        <Card>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderCopy}>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("trip_replay")}</Text>
              <Text style={[styles.sectionTitle, { color: colors.heading }]}>{t("replay_title")}</Text>
            </View>
            <StatusPill label={`${replaySamples.length} ${t("samples_word")}`} tone="neutral" />
          </View>
          <View style={isWide ? styles.replayWideRow : null}>
            <View style={styles.replayMain}>
              <ReplayTimeline
                samples={replaySamples}
                events={detail.events}
                category={resolveTripCategory(detail, vehicleProfile)}
                vehicleWidth={isWide ? Math.min(520, Math.max(400, width * 0.42)) : Math.min(380, Math.max(280, width - 60))}
                interactive={isAdmin}
                onCurrentPoint={setReplayPoint}
                onToggleFullscreen={() => setReplay3dOpen(true)}
              />
            </View>
            <View style={styles.replayMap}>
              <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("map_and_route")}</Text>
              {(selectedTripRoute?.points?.length ?? 0) >= 2 ? (
                <RoutePreview
                  points={selectedTripRoute!.points}
                  events={detail.events}
                  showLegend
                  currentPoint={replayPoint}
                />
              ) : null}
            </View>
          </View>
        </Card>
      ) : !isLive && replayLoading ? (
        <Card>
          <SkeletonCard lines={3} />
        </Card>
      ) : null}

      <Card>
        <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("trip_details")}</Text>
        <View style={[styles.summaryRow, isWide ? styles.summaryRowWide : null]}>
          <AnimatedScoreRing score={detail.score ?? null} size={168} />
          <View style={styles.summaryBody}>
            <View style={styles.header}>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.heading }]}>{`TR-${tripId!.slice(0, 4).toUpperCase()}`}</Text>
                <Text style={[styles.meta, { color: colors.muted }]}>{formatDateTime(processedAt)}</Text>
              </View>
              <PrimaryButton label={t("back_to_history")} onPress={onBack} variant="secondary" />
            </View>

            <View style={styles.badgeRow}>
              <StatusPill
                label={translateDynamic(titleCase(detail.risk_level || "unknown"))}
                tone={detail.risk_level === "high" ? "bad" : detail.risk_level === "medium" ? "warn" : "good"}
              />
              <StatusPill label={`${t("confidence")} ${formatPercent(detail.confidence)}`} tone="neutral" />
            </View>

            <Text style={[styles.copy, { color: colors.muted }]}>
              {detail.reasons.length
                ? translateDynamic(detail.reasons[0])
                : t("no_reasons_for_trip")}
            </Text>
          </View>
        </View>

        <View style={[styles.metricsRow, !isWide ? styles.metricsStack : null]}>
          <MetricTile label={t("probability")} value={formatPercent(detail.risk_probability)} />
          <MetricTile label={t("confidence")} value={formatConfidence(detail.confidence)} />
          <MetricTile label={t("processed")} value={formatDateTime(processedAt)} />
        </View>
      </Card>

      <Card>
        <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("top_reasons")}</Text>
        {detail.reasons.length ? (
          detail.reasons.map((reason) => (
            <View key={reason} style={[styles.reasonRow, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
              <Text style={[styles.reasonText, { color: colors.text }]}>{translateDynamic(reason)}</Text>
            </View>
          ))
        ) : (
          <Text style={[styles.meta, { color: colors.muted }]}>{t("no_reasons_for_trip")}</Text>
        )}
      </Card>

      <Card>
        <Pressable onPress={() => setEventsExpanded((prev) => !prev)} style={styles.summaryHeader}>
          <View style={styles.summaryHeaderLeft}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("generated_events")}</Text>
            <Text style={[styles.summaryTitle, { color: colors.heading }]}>
              {detail.events.length} event{detail.events.length !== 1 ? "s" : ""}
            </Text>
          </View>
          <Text style={[styles.summaryChevron, { color: colors.muted }]}>{eventsExpanded ? "▲" : "▼"}</Text>
        </Pressable>
        {eventsExpanded && detail.events.length ? (
          <View style={styles.eventsList}>
            {groupEventsByType(detail.events).map((group) => (
              <View key={group.key} style={[styles.eventRow, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
                <View style={styles.eventText}>
                  <Text style={[styles.eventTitle, { color: colors.heading }]}>
                    {translateDynamic(titleCase(group.event_type))}
                    <Text style={[styles.eventCount, { color: colors.muted }]}> ×{group.count}</Text>
                  </Text>
                  <Text style={[styles.meta, { color: colors.muted }]}>
                    Avg {Math.round(group.avg_value)} | Max {Math.round(group.max_value)}
                  </Text>
                </View>
                <StatusPill label={`×${group.count}`} tone={group.avg_value > 7 ? "bad" : group.avg_value > 4 ? "warn" : "good"} />
              </View>
            ))}
          </View>
        ) : eventsExpanded && !detail.events.length ? (
          <Text style={[styles.meta, { color: colors.muted }]}>{t("no_events_for_trip")}</Text>
        ) : null}
      </Card>

      {displayRoute?.points.length && !isLive ? (
        <Card>
          <Text style={[styles.eyebrow, { color: colors.muted }]}>{displayRoute === liveRoute ? t("live_route") : "Historical route"}</Text>
          <View style={styles.routeSection}>
            <RoutePreview points={displayRoute.points} snappedPoints={displayRoute.snapped_points ?? []} events={detail.events} />
            <View style={[styles.routeActions, !isWide ? styles.routeActionsStack : null]}>
              <View style={styles.routeActionButton}>
                <PrimaryButton label="Open full screen map" onPress={() => setMapOpen(true)} />
              </View>
            </View>
            <View style={[styles.metricsRow, !isWide ? styles.metricsStack : null]}>
              <MetricTile label="GPS points" value={displayRoute.point_count.toString()} />
              <MetricTile label="Distance" value={formatDistanceKm(routePoints)} />
              <MetricTile label="Avg speed" value={formatAverageSpeedKph(routePoints)} />
            </View>
            <View style={[styles.routeMetaRow, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
              <Text style={[styles.routeMetaText, { color: colors.text }]}>
                Start: {formatDateTime(routePoints[0]?.ts || displayRoute.points[0]?.ts)}
              </Text>
              <Text style={[styles.routeMetaText, { color: colors.text }]}>
                End: {formatDateTime(routePoints[routePoints.length - 1]?.ts || displayRoute.points[displayRoute.points.length - 1]?.ts)}
              </Text>
            </View>
          </View>
        </Card>
      ) : null}

      {"rule_score" in detail || "predicted_label" in detail ? (
        <Card>
          <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("trip_review_detail")}</Text>
          <View style={[styles.metricsRow, !isWide ? styles.metricsStack : null]}>
            <MetricTile label={t("rule_score")} value={"rule_score" in detail ? detail.rule_score?.toString() || "--" : "--"} />
            <MetricTile label={t("predicted_label")} value={"predicted_label" in detail ? detail.predicted_label?.toString() || "--" : "--"} />
            <MetricTile label={t("model_influence")} value={formatPercent(detail.ml_blend_weight)} />
            <MetricTile label={t("events_label")} value={detail.events.length.toString()} />
          </View>

          {/* Review controls — only show when selectedReview is active (from review context) */}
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
                    onPress={async () => {
                      await submitReview(0, reviewNotes);
                      setReviewSubmitted(true);
                    }}
                    loading={busy}
                    variant="secondary"
                  />
                </View>
                <View style={styles.reviewActionButton}>
                  <PrimaryButton
                    label={t("mark_risky")}
                    onPress={async () => {
                      await submitReview(1, reviewNotes);
                      setReviewSubmitted(true);
                    }}
                    loading={busy}
                  />
                </View>
              </View>
              <PrimaryButton
                label={t("clear_label")}
                onPress={async () => {
                  await submitReview(null, reviewNotes);
                  setReviewSubmitted(true);
                }}
                loading={busy}
                variant="danger"
              />
            </View>
          ) : selectedReview && reviewSubmitted ? (
            <StatusPill label="Review submitted" tone="good" />
          ) : null}
        </Card>
      ) : null}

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

function formatDistanceKm(points: TripRoutePoint[]) {
  if (points.length < 2) {
    return "--";
  }

  let distanceKm = 0;
  for (let index = 1; index < points.length; index += 1) {
    distanceKm += haversineKm(points[index - 1], points[index]);
  }
  return `${distanceKm.toFixed(distanceKm >= 10 ? 1 : 2)} km`;
}

function formatAverageSpeedKph(points: TripRoutePoint[]) {
  const speeds = points.filter((point) => typeof point.speed_mps === "number").map((point) => Number(point.speed_mps) * 3.6);
  if (!speeds.length) {
    return "--";
  }
  const average = speeds.reduce((sum, speed) => sum + speed, 0) / speeds.length;
  return `${Math.round(average)} km/h`;
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.lg,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
    flexWrap: "wrap",
  },
  summaryRow: {
    gap: spacing.lg,
    alignItems: "center",
  },
  summaryRowWide: {
    flexDirection: "row",
  },
  summaryBody: {
    flex: 1,
    gap: spacing.md,
  },
  eyebrow: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  sectionTitle: {
    fontSize: type.section,
    fontWeight: "800",
    fontFamily: fontFamily.heading,
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  metricsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  metricsStack: {
    flexDirection: "column",
  },
  meta: {
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 21,
  },
  copy: {
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 22,
  },
  reasonRow: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  reasonText: {
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 21,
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
  summaryTitle: {
    fontSize: type.body,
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
  eventsList: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  eventRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  eventText: {
    flex: 1,
    gap: spacing.xs,
  },
  eventTitle: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
  },
  eventCount: {
    fontSize: type.body,
    fontWeight: "400",
    fontFamily: fontFamily.body,
  },
  routeSection: {
    gap: spacing.md,
  },
  routeActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  routeActionsStack: {
    width: "100%",
  },
  routeActionButton: {
    minWidth: 220,
  },
  routeMetaRow: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  routeMetaText: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
    lineHeight: 18,
  },
  fullscreenMapShell: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  fullscreenHeader: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  fullscreenCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  fullscreenMapCard: {
    flex: 1,
  },
  closeButton: {
    minHeight: 44,
    minWidth: 92,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonText: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
  },
  reviewSection: {
    marginTop: spacing.md,
    gap: spacing.md,
    borderTopWidth: 1,
    paddingTop: spacing.md,
  },
  reviewActions: {
    flexDirection: "row",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  reviewActionButton: {
    flex: 1,
    minWidth: 140,
  },
  liveCard: {
    borderWidth: 1,
    borderColor: "rgba(125, 211, 252, 0.35)",
  },
  liveHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
    flexWrap: "wrap",
  },
  liveHeaderCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  liveVehicleStage: {
    alignItems: "center",
    marginVertical: spacing.sm,
    flex: 1,
    minWidth: 300,
    gap: spacing.sm,
  },
  view3dButton: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  view3dButtonText: {
    fontSize: type.caption,
    fontWeight: "800",
    fontFamily: fontFamily.heading,
  },
  admin3dShell: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  admin3dHeader: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  admin3dStage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 420,
  },
  liveMapRow: {
    gap: spacing.lg,
  },
  liveMapRowWide: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  liveMapPanel: {
    flex: 1,
    minWidth: 300,
    gap: spacing.sm,
  },
  liveMapHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  liveMapTitle: {
    fontSize: type.body,
    fontWeight: "800",
    fontFamily: fontFamily.heading,
  },
  liveMapEmpty: {
    minHeight: 180,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    justifyContent: "center",
  },
  replayWideRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.lg,
  },
  replayMain: {
    flex: 2,
    minWidth: 320,
  },
  replayMap: {
    flex: 1,
    minWidth: 260,
    gap: spacing.sm,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
    flexWrap: "wrap",
  },
  cardHeaderCopy: {
    flex: 1,
    gap: spacing.xs,
  },
  liveBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  liveCounters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  liveAlertList: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  liveAlertRow: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  liveAlertDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveAlertText: {
    flex: 1,
    fontSize: type.caption,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
  },
  /* Fullscreen 3D replay styles */
  fs3dShell: {
    flex: 1,
    backgroundColor: "#080C14",
  },
  fs3dTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  fs3dTopBarLeft: {
    gap: 2,
  },
  fs3dTopBarRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  fs3dCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  fs3dCloseText: {
    color: "#E8ECF0",
    fontSize: 18,
    fontWeight: "700",
  },
  fs3dStage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  fs3dControls: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    paddingTop: spacing.sm,
  },
  fs3dPipMap: {
    position: "absolute",
    bottom: 100,
    right: 16,
    width: 220,
    borderRadius: radius.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(0,212,255,0.25)",
  },
  fs3dPipHeader: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderBottomWidth: 1,
  },
});
