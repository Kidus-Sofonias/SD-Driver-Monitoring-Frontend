import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PanResponder, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useI18n, type TranslationKey } from "../i18n";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";
import type { DrivingEvent, TripSample } from "../types/api";
import { Vehicle3DView } from "./Vehicle3DView";

/**
 * ReplayTimeline — YouTube-style trip replay player.
 *
 * Features:
 * - Drag-to-scrub timeline bar (PanResponder for smooth touch drag)
 * - Play / Pause / Skip ±10s / Restart / Go-to-end
 * - Time display (elapsed / total)
 * - Event markers on the timeline
 * - Keyboard shortcuts on web (Space, J, L, ←, →, Home, End, 0-9)
 * - Fullscreen toggle button
 */

const PLAYBACK_SPEED = 4;
const MIN_FRAME_MS = 40;
const SEEK_STEP = 10;
const ARROW_STEP = 5;

/* ── helpers ─────────────────────────────────────────────────────── */

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function fmtElapsed(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function deriveMotion(samples: TripSample[], i: number) {
  const cur = samples[i];
  const prev = samples[i - 1];
  let long = 0;
  if (prev && cur?.speed_mps != null && prev.speed_mps != null) {
    const dt = (new Date(cur.ts).getTime() - new Date(prev.ts).getTime()) / 1000;
    if (dt > 0 && dt <= 15) long = (cur.speed_mps - prev.speed_mps) / dt;
  }
  const lat = cur?.speed_mps != null && cur.gz != null ? cur.speed_mps * cur.gz : 0;
  const vert = cur?.az != null ? cur.az - 9.81 : 0;
  return { longitudinal: long, lateral: lat, vertical: vert };
}

/* ── types ───────────────────────────────────────────────────────── */

type Props = {
  samples: TripSample[];
  events: DrivingEvent[];
  category?: string | null;
  vehicleWidth?: number;
  showVehicle?: boolean;
  interactive?: boolean;
  compact?: boolean;
  onCurrentPoint?: (point: { lat: number; lon: number } | null) => void;
  onCurrentIndex?: (index: number) => void;
  onToggleFullscreen?: () => void;
};

/* ── component ───────────────────────────────────────────────────── */

export function ReplayTimeline({
  samples,
  events,
  category,
  vehicleWidth = 380,
  showVehicle = true,
  interactive = false,
  compact = false,
  onCurrentPoint,
  onCurrentIndex,
  onToggleFullscreen,
}: Props) {
  const colors = useThemeColors();
  const { t } = useI18n();

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const idxRef = useRef(0);
  const playRef = useRef(false);
  const stampRef = useRef(0);
  const timeRef = useRef(0);

  useEffect(() => { idxRef.current = index; if (samples[index]) timeRef.current = new Date(samples[index].ts).getTime(); }, [index]);
  useEffect(() => { playRef.current = playing; }, [playing]);

  useEffect(() => { if (!playing && idxRef.current === 0 && samples.length > 0) setIndex(samples.length - 1); }, [samples.length, playing]);

  /* ── playback loop ── */
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      const dt = last ? now - last : MIN_FRAME_MS;
      last = now;
      if (playRef.current && dt >= MIN_FRAME_MS && samples.length > 1 && !isDragging) {
        const end = samples[samples.length - 1]?.ts ? new Date(samples[samples.length - 1].ts).getTime() : 0;
        const cur = timeRef.current || (samples[idxRef.current]?.ts ? new Date(samples[idxRef.current].ts).getTime() : 0);
        const next = Math.min(end, cur + dt * PLAYBACK_SPEED);
        timeRef.current = next;
        let lo = 0, hi = samples.length - 1;
        while (lo < hi) {
          const mid = Math.ceil((lo + hi) / 2);
          if (samples[mid]?.ts && new Date(samples[mid].ts).getTime() <= next) lo = mid; else hi = mid - 1;
        }
        idxRef.current = lo;
        setIndex(lo);
        if (next >= end) setPlaying(false);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [samples, isDragging]);

  const t0 = useMemo(() => samples[0]?.ts ? new Date(samples[0].ts).getTime() : Date.now(), [samples]);
  const t1 = useMemo(() => samples.length ? (samples[samples.length - 1]?.ts ? new Date(samples[samples.length - 1].ts).getTime() : t0) : t0, [samples, t0]);
  const totalMs = Math.max(0, t1 - t0);

  const cur = samples[index];
  const motion = samples.length ? deriveMotion(samples, index) : { longitudinal: 0, lateral: 0, vertical: 0 };
  const speedKmh = cur?.speed_mps != null ? Math.max(0, Math.round(cur.speed_mps * 3.6)) : null;
  const fraction = samples.length > 1 ? index / (samples.length - 1) : 0;
  const elapsedMs = cur?.ts ? new Date(cur.ts).getTime() - t0 : 0;

  useEffect(() => {
    if (onCurrentPoint) {
      onCurrentPoint(cur && cur.lat != null && cur.lon != null ? { lat: cur.lat, lon: cur.lon } : null);
    }
    if (onCurrentIndex) {
      onCurrentIndex(index);
    }
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const markers = useMemo(() => {
    if (!samples.length || !events.length) return [];
    const span = Math.max(1, t1 - t0);
    return events.filter((e) => e.occurred_at).map((event) => {
      const ts = new Date(event.occurred_at as string).getTime();
      const frac = clamp((ts - t0) / span, 0, 1);
      let nearest = 0, best = Infinity;
      samples.forEach((s, i) => {
        if (!s.ts) return;
        const d = Math.abs(new Date(s.ts).getTime() - ts);
        if (d < best) { best = d; nearest = i; }
      });
      return { event, frac, nearest };
    });
  }, [samples, events, t0, t1]);

  const activeMarker = markers.find((m) => m.nearest === index)?.event;

  const eventColor = useCallback((eventType: string) => {
    if (eventType === "emergency_brake") return colors.highRisk;
    if (eventType === "severe_overspeed") return colors.caution;
    if (eventType === "sharp_turn") return colors.sky;
    if (eventType === "hard_acceleration") return colors.lime;
    if (eventType === "potential_accident") return colors.highRisk;
    return colors.caution;
  }, [colors]);

  const seekTo = useCallback((target: number) => {
    if (!samples.length) return;
    const next = clamp(target, 0, samples.length - 1);
    const sample = samples[next];
    if (!sample?.ts) return;
    idxRef.current = next;
    timeRef.current = new Date(sample.ts).getTime();
    setIndex(next);
  }, [samples]);

  const seekFraction = useCallback((f: number) => {
    seekTo(Math.round(f * (samples.length - 1)));
  }, [samples.length, seekTo]);

  const seekSecs = useCallback((secs: number) => {
    if (!samples.length) return;
    const currentSample = samples[idxRef.current];
    if (!currentSample?.ts) return;
    const curTs = new Date(currentSample.ts).getTime();
    const targetTs = curTs + secs * 1000;
    let nearest = idxRef.current, best = Infinity;
    samples.forEach((s, i) => {
      if (!s.ts) return;
      const d = Math.abs(new Date(s.ts).getTime() - targetTs);
      if (d < best) { best = d; nearest = i; }
    });
    seekTo(nearest);
  }, [samples, seekTo]);

  const togglePlay = useCallback(() => {
    if (!samples.length) return;
    if (!playRef.current && idxRef.current >= samples.length - 1) seekTo(0);
    setPlaying((p) => !p);
  }, [samples.length, seekTo]);

  const restart = useCallback(() => { seekTo(0); setPlaying(false); }, [seekTo]);
  const goEnd = useCallback(() => { seekTo(samples.length - 1); setPlaying(false); }, [samples.length, seekTo]);

  useEffect(() => { if (activeMarker) stampRef.current += 1; }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (Platform.OS !== "web") return;
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      switch (e.key) {
        case " ": case "k": case "K": e.preventDefault(); togglePlay(); break;
        case "j": case "J": e.preventDefault(); seekSecs(-SEEK_STEP); break;
        case "l": case "L": e.preventDefault(); seekSecs(SEEK_STEP); break;
        case "ArrowLeft": e.preventDefault(); seekSecs(-ARROW_STEP); break;
        case "ArrowRight": e.preventDefault(); seekSecs(ARROW_STEP); break;
        case "Home": e.preventDefault(); restart(); break;
        case "End": e.preventDefault(); goEnd(); break;
        default: {
          const n = Number(e.key);
          if (!Number.isNaN(n) && n >= 0 && n <= 9 && samples.length > 1) {
            e.preventDefault(); seekTo(Math.round((n / 9) * (samples.length - 1)));
          }
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [samples.length, togglePlay, seekSecs, seekTo, restart, goEnd]);

  /* ── render ── */

  if (compact) {
    return (
      <View style={styles.compactRoot}>
        {showVehicle && (
          <View style={styles.speedBar}>
            <Text style={[styles.speedValue, { color: colors.heading }]}>{speedKmh ?? "--"}</Text>
            <Text style={[styles.speedUnit, { color: colors.muted }]}>km/h</Text>
          </View>
        )}
        <ScrubBar fraction={fraction} trackWidth={trackWidth} setTrackWidth={setTrackWidth} markers={markers} colors={colors} eventColor={eventColor} seekFraction={seekFraction} seekTo={seekTo} setIsDragging={setIsDragging} />
        <TransportControls playing={playing} togglePlay={togglePlay} restart={restart} goEnd={goEnd} seekSecs={seekSecs} elapsedMs={elapsedMs} totalMs={totalMs} onToggleFullscreen={onToggleFullscreen} colors={colors} t={t} />
        {activeMarker && <EventBanner event={activeMarker} colors={colors} eventColor={eventColor} />}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {showVehicle && (
        <View style={styles.playerRow}>
          <View style={styles.threeDContainer}>
            <Vehicle3DView
              category={category}
              speedMps={cur?.speed_mps ?? null}
              longitudinalAccel={motion.longitudinal}
              lateralAccel={motion.lateral}
              verticalAccel={motion.vertical}
              criticalStamp={stampRef.current}
              width={vehicleWidth}
              showHud
              paused={!playing}
              interactive={interactive}
            />
          </View>
          <View style={styles.readoutPanel}>
            <Text style={[styles.readoutBig, { color: colors.heading }]}>{speedKmh ?? "--"}</Text>
            <Text style={[styles.readoutUnit, { color: colors.muted }]}>km/h</Text>
            <View style={styles.readoutDivider} />
            <Text style={[styles.readoutSmall, { color: colors.muted }]}>Long: {motion.longitudinal.toFixed(1)} m/s²</Text>
            <Text style={[styles.readoutSmall, { color: colors.muted }]}>Lat: {motion.lateral.toFixed(1)} m/s²</Text>
            <Text style={[styles.readoutSmall, { color: colors.muted }]}>Vert: {motion.vertical.toFixed(1)} m/s²</Text>
          </View>
        </View>
      )}

      <ScrubBar fraction={fraction} trackWidth={trackWidth} setTrackWidth={setTrackWidth} markers={markers} colors={colors} eventColor={eventColor} seekFraction={seekFraction} seekTo={seekTo} setIsDragging={setIsDragging} />

      <TransportControls playing={playing} togglePlay={togglePlay} restart={restart} goEnd={goEnd} seekSecs={seekSecs} elapsedMs={elapsedMs} totalMs={totalMs} onToggleFullscreen={onToggleFullscreen} colors={colors} t={t} />

      <Text style={[styles.kbdHint, { color: colors.muted }]}>
        Space/K play · J/L ±10s · ←/→ ±5s · Home/End · 0–9 jump
      </Text>

      {activeMarker && <EventBanner event={activeMarker} colors={colors} eventColor={eventColor} />}
    </View>
  );
}

/* ── ScrubBar with PanResponder drag support ─────────────────────── */

function ScrubBar({
  fraction, trackWidth, setTrackWidth, markers, colors, eventColor, seekFraction, seekTo, setIsDragging,
}: {
  fraction: number;
  trackWidth: number;
  setTrackWidth: (w: number) => void;
  markers: Array<{ event: DrivingEvent; frac: number; nearest: number }>;
  colors: ReturnType<typeof useThemeColors>;
  eventColor: (type: string) => string;
  seekFraction: (f: number) => void;
  seekTo: (i: number) => void;
  setIsDragging: (v: boolean) => void;
}) {
  const trackRef = useRef<View>(null);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => false,
      onPanResponderGrant: (evt) => {
        setIsDragging(true);
        const width = evt.nativeEvent.locationX ?? 0;
        // Don't use locationX during grant — use moveStart
      },
      onPanResponderMove: (evt) => {
        if (trackWidth > 0) {
          // Use pageX relative to the track
          const touch = evt.nativeEvent;
          if (trackRef.current) {
            trackRef.current.measure((_fx, _fy, w) => {
              // We'll use a simpler approach below
            });
          }
          // Fallback: use locationX from the event directly
          const x = (touch as any).locationX ?? 0;
          seekFraction(clamp(x / Math.max(1, trackWidth), 0, 1));
        }
      },
      onPanResponderRelease: (evt) => {
        setIsDragging(false);
        if (trackWidth > 0) {
          const x = (evt.nativeEvent as any).locationX ?? 0;
          seekFraction(clamp(x / Math.max(1, trackWidth), 0, 1));
        }
      },
      onPanResponderTerminate: () => {
        setIsDragging(false);
      },
    })
  ).current;

  return (
    <View
      ref={trackRef}
      style={[styles.trackOuter, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
    >
      <View
        style={styles.trackInner}
        {...panResponder.panHandlers}
      >
        <View style={[styles.trackFill, { backgroundColor: colors.accentStrong, width: `${fraction * 100}%` }]} />
        {markers.map((m, i) => (
          <Pressable
            key={`${m.event.id}-${i}`}
            style={[styles.eventTick, { left: `${Math.max(1, Math.min(99, m.frac * 100))}%`, backgroundColor: eventColor(m.event.event_type) }]}
            onPress={() => seekTo(m.nearest)}
            hitSlop={8}
          />
        ))}
        <View style={[styles.thumb, { backgroundColor: colors.accentStrong, left: `${Math.max(0, Math.min(100, fraction * 100))}%` }]} />
      </View>
    </View>
  );
}

/* ── YouTube-style transport controls ────────────────────────────── */

function TransportControls({
  playing, togglePlay, restart, goEnd, seekSecs, elapsedMs, totalMs, onToggleFullscreen, colors, t,
}: {
  playing: boolean;
  togglePlay: () => void;
  restart: () => void;
  goEnd: () => void;
  seekSecs: (s: number) => void;
  elapsedMs: number;
  totalMs: number;
  onToggleFullscreen?: () => void;
  colors: ReturnType<typeof useThemeColors>;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}) {
  return (
    <View style={styles.controls}>
      <Btn onPress={restart} colors={colors}>⏮</Btn>
      <Btn onPress={() => seekSecs(-SEEK_STEP)} colors={colors}>-10s</Btn>
      <Pressable onPress={togglePlay} style={[styles.playBtn, { backgroundColor: colors.accentStrong }]} accessibilityRole="button">
        <Text style={styles.playIcon}>{playing ? "❚❚" : "▶"}</Text>
        <Text style={[styles.playLabel, { color: "#08111C" }]}>{playing ? t("pause") : t("play")}</Text>
      </Pressable>
      <Btn onPress={() => seekSecs(SEEK_STEP)} colors={colors}>+10s</Btn>
      <Btn onPress={goEnd} colors={colors}>⏭</Btn>

      <View style={styles.timeWrap}>
        <Text style={[styles.timeText, { color: colors.heading }]}>{fmtElapsed(elapsedMs)}</Text>
        <Text style={[styles.timeSep, { color: colors.muted }]}>/</Text>
        <Text style={[styles.timeTotal, { color: colors.muted }]}>{fmtElapsed(totalMs)}</Text>
      </View>

      {onToggleFullscreen && (
        <Pressable
          onPress={onToggleFullscreen}
          style={[styles.ctrlBtn, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
          accessibilityRole="button"
          accessibilityLabel="Open fullscreen 3D view"
        >
          <Text style={[styles.ctrlLabel, { color: colors.heading }]}>⛶ Full</Text>
        </Pressable>
      )}
    </View>
  );
}

function Btn({ onPress, children, colors }: { onPress: () => void; children: React.ReactNode; colors: ReturnType<typeof useThemeColors> }) {
  return (
    <Pressable onPress={onPress} style={[styles.ctrlBtn, { backgroundColor: colors.panelRaised, borderColor: colors.line }]} accessibilityRole="button">
      <Text style={[styles.ctrlLabel, { color: colors.muted }]}>{children}</Text>
    </Pressable>
  );
}

function EventBanner({ event, colors, eventColor }: { event: DrivingEvent; colors: ReturnType<typeof useThemeColors>; eventColor: (type: string) => string }) {
  return (
    <View style={[styles.eventBanner, { backgroundColor: colors.panelRaised, borderColor: eventColor(event.event_type) }]}>
      <View style={[styles.eventDot, { backgroundColor: eventColor(event.event_type) }]} />
      <Text style={[styles.eventType, { color: colors.heading }]} numberOfLines={1}>
        {event.event_type.replace(/_/g, " ")}
      </Text>
      <Text style={[styles.eventValue, { color: colors.muted }]}>
        {Math.abs(event.value).toFixed(1)}
      </Text>
    </View>
  );
}

/* ── styles ──────────────────────────────────────────────────────── */

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  compactRoot: { gap: spacing.sm },
  playerRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  threeDContainer: { flexShrink: 0 },
  readoutPanel: { flex: 1, gap: 2 },
  readoutBig: { fontSize: 44, fontWeight: "900", fontFamily: fontFamily.display, letterSpacing: -1, lineHeight: 48 },
  readoutUnit: { fontSize: type.caption, fontWeight: "700", fontFamily: fontFamily.heading, letterSpacing: 0.5, textTransform: "uppercase" as const },
  readoutDivider: { height: 1, backgroundColor: "rgba(255,255,255,0.08)", marginVertical: spacing.xs },
  readoutSmall: { fontSize: type.caption, fontFamily: fontFamily.body },
  speedBar: { flexDirection: "row", alignItems: "baseline", gap: spacing.xs },
  speedValue: { fontSize: 32, fontWeight: "900", fontFamily: fontFamily.display, letterSpacing: -1 },
  speedUnit: { fontSize: type.caption, fontWeight: "700", fontFamily: fontFamily.heading, textTransform: "uppercase" as const },
  trackOuter: { borderWidth: 1, borderRadius: radius.pill, paddingVertical: spacing.sm, paddingHorizontal: spacing.sm },
  trackInner: { height: 36, justifyContent: "center", position: "relative" as const },
  trackFill: { position: "absolute" as const, left: 0, height: 4, borderRadius: 2 },
  eventTick: { position: "absolute" as const, width: 4, height: 16, borderRadius: 2, marginLeft: -2 },
  thumb: { position: "absolute" as const, width: 16, height: 16, borderRadius: 8, marginLeft: -8, borderWidth: 2, borderColor: "#0A1522" },
  controls: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  ctrlBtn: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, minHeight: 38 },
  ctrlLabel: { fontSize: type.caption, fontWeight: "700", fontFamily: fontFamily.heading, letterSpacing: 0.4, textTransform: "uppercase" as const },
  playBtn: { flexDirection: "row", alignItems: "center", gap: spacing.xs, borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, minHeight: 42 },
  playIcon: { fontSize: type.body, fontWeight: "900", color: "#08111C" },
  playLabel: { fontSize: type.caption, fontWeight: "800", fontFamily: fontFamily.heading, letterSpacing: 0.4, textTransform: "uppercase" as const },
  timeWrap: { flex: 1, flexDirection: "row", justifyContent: "flex-end", alignItems: "baseline", gap: spacing.xs },
  timeText: { fontSize: type.body, fontWeight: "800", fontFamily: fontFamily.display },
  timeSep: { fontSize: type.caption, fontFamily: fontFamily.body },
  timeTotal: { fontSize: type.caption, fontFamily: fontFamily.body },
  kbdHint: { fontSize: type.micro, fontFamily: fontFamily.body, opacity: 0.6 },
  eventBanner: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  eventDot: { width: 8, height: 8, borderRadius: 4 },
  eventType: { flex: 1, fontSize: type.body, fontWeight: "700", fontFamily: fontFamily.heading, textTransform: "capitalize" as const },
  eventValue: { fontSize: type.section, fontWeight: "800", fontFamily: fontFamily.display },
});
