import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useI18n } from "../i18n";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";
import type { DrivingEvent, TripSample } from "../types/api";
import { VehicleVisualization } from "./VehicleVisualization";

/**
 * ReplayTimeline — synchronized trip replay (Phase 7 polish).
 *
 * Scrubs the raw sensor timeline of a trip with the 3D vehicle, a speed/
 * accel readout and event markers on one track: play / pause, tap-to-seek,
 * and jump-to-event. The vehicle is fed the SAME derived signals the live
 * view uses (dv/dt longitudinal, speed*gz lateral, az-g vertical) so replay
 * and live telemetry look identical — the foundation for forensics.
 */

const PLAYBACK_SPEED = 4; // 4x real time while playing
const MIN_MS_BETWEEN_FRAMES = 40;

type Props = {
  samples: TripSample[];
  events: DrivingEvent[];
  category?: string | null;
  vehicleWidth?: number;
  showVehicle?: boolean;
};

type DerivedMotion = {
  longitudinal: number;
  lateral: number;
  vertical: number;
};

function deriveMotion(samples: TripSample[], index: number): DerivedMotion {
  const sample = samples[index];
  const prev = samples[index - 1];
  let longitudinal = 0;
  if (prev && sample.speed_mps != null && prev.speed_mps != null) {
    const dt = (new Date(sample.ts).getTime() - new Date(prev.ts).getTime()) / 1000;
    if (dt > 0 && dt <= 15) {
      longitudinal = (sample.speed_mps - prev.speed_mps) / dt;
    }
  }
  const lateral = sample.speed_mps != null && sample.gz != null ? sample.speed_mps * sample.gz : 0;
  const vertical = sample.az != null ? sample.az - 9.81 : 0;
  return { longitudinal, lateral, vertical };
}

function formatElapsed(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function ReplayTimeline({ samples, events, category, vehicleWidth = 300, showVehicle = true }: Props) {
  const colors = useThemeColors();
  const { t } = useI18n();

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);
  const indexRef = useRef(0);
  const playingRef = useRef(false);
  const criticalStampRef = useRef(0);

  useEffect(() => {
    indexRef.current = index;
  }, [index]);
  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  // Keep the scrub position pinned to the end while samples arrive (live grow).
  useEffect(() => {
    if (!playing && indexRef.current === 0) {
      setIndex(samples.length - 1);
    }
  }, [samples.length, playing]);

  // Playback loop: advance the index at ~4x real time.
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      const elapsed = last ? now - last : MIN_MS_BETWEEN_FRAMES;
      last = now;
      if (playingRef.current && elapsed >= MIN_MS_BETWEEN_FRAMES) {
        const prevTs = new Date(samples[indexRef.current].ts).getTime();
        const nextIdx = indexRef.current + 1;
        const next = samples[nextIdx];
        if (!next) {
          setPlaying(false);
          return;
        }
        // Advance by real-time delta so replay speed is constant regardless
        // of the sample rate of the source data.
        const nextTs = new Date(next.ts).getTime();
        const sampleDt = Math.max(0.1, (nextTs - prevTs) / 1000);
        const step = Math.max(1, Math.round((elapsed / 1000) * PLAYBACK_SPEED / sampleDt));
        const target = Math.min(samples.length - 1, indexRef.current + step);
        indexRef.current = target;
        setIndex(target);
        if (target >= samples.length - 1) {
          setPlaying(false);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [samples]);

  const timelineStart = useMemo(() => {
    const first = samples[0];
    return first ? new Date(first.ts).getTime() : Date.now();
  }, [samples]);
  const timelineEnd = useMemo(() => {
    const last = samples[samples.length - 1];
    return last ? new Date(last.ts).getTime() : timelineStart;
  }, [samples, timelineStart]);

  const motion = samples.length ? deriveMotion(samples, index) : { longitudinal: 0, lateral: 0, vertical: 0 };
  const current = samples[index];
  const speedKmh = current?.speed_mps != null ? Math.max(0, Math.round(current.speed_mps * 3.6)) : null;

  // Event markers: fraction position of each event on the track + label.
  const markers = useMemo(() => {
    if (!samples.length || !events.length) {
      return [];
    }
    const span = Math.max(1, timelineEnd - timelineStart);
    return events
      .filter((event) => event.occurred_at)
      .map((event) => {
        const ts = new Date(event.occurred_at as string).getTime();
        const fraction = Math.max(0, Math.min(1, (ts - timelineStart) / span));
        // Snap to the nearest sample index for seeking.
        let nearest = 0;
        let best = Infinity;
        samples.forEach((sample, i) => {
          const d = Math.abs(new Date(sample.ts).getTime() - ts);
          if (d < best) {
            best = d;
            nearest = i;
          }
        });
        return { event, fraction, nearest };
      });
  }, [samples, events, timelineStart, timelineEnd]);

  const currentEvent = markers.find((m) => m.nearest === index)?.event;

  function seekToFraction(fraction: number) {
    if (!samples.length) {
      return;
    }
    const target = Math.max(0, Math.min(samples.length - 1, Math.round(fraction * (samples.length - 1))));
    indexRef.current = target;
    setIndex(target);
  }

  // Bump the critical flash whenever the replayed sample sits on a critical event.
  useEffect(() => {
    if (currentEvent && (currentEvent.event_type === "emergency_brake" || currentEvent.event_type === "severe_overspeed")) {
      criticalStampRef.current += 1;
    }
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const elapsedMs = current ? new Date(current.ts).getTime() - timelineStart : 0;
  const fraction = samples.length > 1 ? index / (samples.length - 1) : 0;

  return (
    <View style={styles.root}>
      {showVehicle ? (
        <View style={styles.vehicleRow}>
          <VehicleVisualization
            category={category}
            speedMps={current?.speed_mps ?? null}
            longitudinalAccel={motion.longitudinal}
            lateralAccel={motion.lateral}
            verticalAccel={motion.vertical}
            criticalStamp={criticalStampRef.current}
            width={vehicleWidth}
            showHud
            paused={!playing}
          />
          <View style={styles.readout}>
            <Text style={[styles.readoutValue, { color: colors.heading }]}>{speedKmh ?? "--"}</Text>
            <Text style={[styles.readoutLabel, { color: colors.muted }]}>{t("kmh")}</Text>
            <Text style={[styles.readoutMeta, { color: colors.muted }]}>
              {motion.longitudinal.toFixed(1)} m/s²
            </Text>
            <Text style={[styles.readoutMeta, { color: colors.muted }]}>
              {motion.lateral.toFixed(1)} m/s² lat
            </Text>
          </View>
        </View>
      ) : null}

      {/* Scrubber */}
      <View
        style={[styles.trackWrap, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
        onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
      >
        <Pressable
          style={styles.trackPress}
          onPress={(event) => {
            if (trackWidth > 0) {
              seekToFraction(event.nativeEvent.locationX / trackWidth);
            }
          }}
        >
          <View style={[styles.trackFill, { backgroundColor: colors.accentStrong, width: `${fraction * 100}%` }]} />
          {/* Event markers */}
          {markers.map((marker, i) => {
            const critical = marker.event.event_type === "emergency_brake" || marker.event.event_type === "severe_overspeed";
            return (
              <Pressable
                key={`${marker.event.id}-${i}`}
                style={[
                  styles.eventTick,
                  {
                    left: `${Math.max(1, Math.min(99, marker.fraction * 100))}%`,
                    backgroundColor: critical ? colors.highRisk : colors.caution,
                  },
                ]}
                onPress={() => {
                  indexRef.current = marker.nearest;
                  setIndex(marker.nearest);
                }}
                hitSlop={8}
              />
            );
          })}
          {/* Thumb */}
          <View
            style={[
              styles.thumb,
              { backgroundColor: colors.accentStrong, left: `${Math.max(0, Math.min(100, fraction * 100))}%` },
            ]}
          />
        </Pressable>
      </View>

      {/* Transport controls */}
      <View style={styles.controls}>
        <Pressable
          onPress={() => {
            if (!playing && indexRef.current >= samples.length - 1) {
              indexRef.current = 0;
              setIndex(0);
            }
            setPlaying((p) => !p);
          }}
          style={[styles.transportButton, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
        >
          <Text style={[styles.transportIcon, { color: colors.heading }]}>{playing ? "❚❚" : "▶"}</Text>
          <Text style={[styles.transportLabel, { color: colors.muted }]}>{playing ? t("pause") : t("play")}</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            indexRef.current = 0;
            setIndex(0);
            setPlaying(false);
          }}
          style={[styles.transportButton, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
        >
          <Text style={[styles.transportLabel, { color: colors.muted }]}>⏮ {t("restart")}</Text>
        </Pressable>
        <View style={styles.timeWrap}>
          <Text style={[styles.timeText, { color: colors.heading }]}>{formatElapsed(elapsedMs)}</Text>
          <Text style={[styles.timeLabel, { color: colors.muted }]}>
            / {formatElapsed(Math.max(0, timelineEnd - timelineStart))}
          </Text>
        </View>
      </View>

      {currentEvent ? (
        <View style={[styles.eventBanner, { backgroundColor: colors.panelRaised, borderColor: currentEvent.event_type === "emergency_brake" ? colors.highRisk : colors.line }]}>
          <View style={[styles.eventDot, { backgroundColor: currentEvent.event_type === "emergency_brake" ? colors.highRisk : colors.caution }]} />
          <Text style={[styles.eventText, { color: colors.heading }]} numberOfLines={1}>
            {currentEvent.event_type.replace(/_/g, " ")}
          </Text>
          <Text style={[styles.eventMeta, { color: colors.muted }]}>
            {Math.abs(currentEvent.value).toFixed(1)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.md,
  },
  vehicleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  readout: {
    flex: 1,
    gap: 2,
  },
  readoutValue: {
    fontSize: 44,
    fontWeight: "900",
    fontFamily: fontFamily.display,
    letterSpacing: -1,
    lineHeight: 48,
  },
  readoutLabel: {
    fontSize: type.caption,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  readoutMeta: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
  },
  trackWrap: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  trackPress: {
    height: 26,
    justifyContent: "center",
    position: "relative",
  },
  trackFill: {
    position: "absolute",
    left: 0,
    height: 4,
    borderRadius: 2,
  },
  eventTick: {
    position: "absolute",
    width: 4,
    height: 14,
    borderRadius: 2,
  },
  thumb: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    marginLeft: -7,
    borderWidth: 2,
    borderColor: "#0A1522",
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  transportButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  transportIcon: {
    fontSize: type.body,
    fontWeight: "800",
  },
  transportLabel: {
    fontSize: type.caption,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  timeWrap: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "baseline",
    gap: spacing.xs,
  },
  timeText: {
    fontSize: type.body,
    fontWeight: "800",
    fontFamily: fontFamily.display,
  },
  timeLabel: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
  },
  eventBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  eventDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  eventText: {
    flex: 1,
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    textTransform: "capitalize",
  },
  eventMeta: {
    fontSize: type.section,
    fontWeight: "800",
    fontFamily: fontFamily.display,
  },
});
