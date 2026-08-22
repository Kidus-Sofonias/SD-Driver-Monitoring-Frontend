import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useI18n } from "../i18n";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";
import type { DrivingEvent, TripSample } from "../types/api";
import { Vehicle3DView } from "./Vehicle3DView";

/**
 * ReplayTimeline — synchronized trip replay with a polished, dashboard-grade UI.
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
  interactive?: boolean;
  /** Fires with the replayed sample's GPS position whenever the scrub moves. */
  onCurrentPoint?: (point: { lat: number; lon: number } | null) => void;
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

const SEEK_STEP_SECONDS = 10;
const ARROW_STEP_SECONDS = 5;

/** Mini speed waveform: one thin bar per sample, height ∝ speed. */
function SpeedWaveform({
  samples,
  fraction,
  currentColor,
  dimColor,
}: {
  samples: TripSample[];
  fraction: number;
  currentColor: string;
  dimColor: string;
}) {
  const maxSpeed = useMemo(() => {
    let m = 1;
    for (const s of samples) {
      if (s.speed_mps != null && s.speed_mps > m) m = s.speed_mps;
    }
    return m;
  }, [samples]);

  // Downsample to at most 120 bars for performance
  const step = Math.max(1, Math.ceil(samples.length / 120));
  const bars: number[] = [];
  for (let i = 0; i < samples.length; i += step) {
    const s = samples[i];
    bars.push(s.speed_mps != null ? s.speed_mps / maxSpeed : 0);
  }

  return (
    <View style={waveformStyles.row}>
      {bars.map((h, i) => {
        const barFraction = i / Math.max(1, bars.length - 1);
        const isPast = barFraction <= fraction;
        return (
          <View
            key={i}
            style={[
              waveformStyles.bar,
              {
                height: Math.max(2, h * 32),
                backgroundColor: isPast ? currentColor : dimColor,
                opacity: isPast ? 0.9 : 0.3,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const waveformStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 34,
    gap: 1,
    overflow: "hidden",
  },
  bar: {
    flex: 1,
    minWidth: 1,
    borderRadius: 1,
  },
});

export function ReplayTimeline({
  samples,
  events,
  category,
  vehicleWidth = 380,
  showVehicle = true,
  interactive = false,
  onCurrentPoint,
}: Props) {
  const colors = useThemeColors();
  const { t } = useI18n();

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);
  const indexRef = useRef(0);
  const playingRef = useRef(false);
  const criticalStampRef = useRef(0);
  const playbackTimeRef = useRef(0);

  useEffect(() => {
    indexRef.current = index;
    if (samples[index]) {
      playbackTimeRef.current = new Date(samples[index].ts).getTime();
    }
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
      if (playingRef.current && elapsed >= MIN_MS_BETWEEN_FRAMES && samples.length > 1) {
        const end = new Date(samples[samples.length - 1].ts).getTime();
        const currentTime = playbackTimeRef.current || new Date(samples[indexRef.current].ts).getTime();
        const nextTime = Math.min(end, currentTime + elapsed * PLAYBACK_SPEED);
        playbackTimeRef.current = nextTime;

        let low = 0;
        let high = samples.length - 1;
        while (low < high) {
          const middle = Math.ceil((low + high) / 2);
          if (new Date(samples[middle].ts).getTime() <= nextTime) {
            low = middle;
          } else {
            high = middle - 1;
          }
        }
        indexRef.current = low;
        setIndex(low);
        if (nextTime >= end) {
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

  // Surface the replayed GPS position so a map beside the replay can follow it.
  useEffect(() => {
    const sample = samples[index];
    if (onCurrentPoint) {
      onCurrentPoint(
        sample && sample.lat != null && sample.lon != null ? { lat: sample.lat, lon: sample.lon } : null
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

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

  function seekToIndex(target: number) {
    if (!samples.length) {
      return;
    }
    const next = Math.max(0, Math.min(samples.length - 1, target));
    indexRef.current = next;
    playbackTimeRef.current = new Date(samples[next].ts).getTime();
    setIndex(next);
  }

  function seekToFraction(fraction: number) {
    if (!samples.length) {
      return;
    }
    const target = Math.max(0, Math.min(samples.length - 1, Math.round(fraction * (samples.length - 1))));
    seekToIndex(target);
  }

  function seekBySeconds(seconds: number) {
    if (!samples.length) {
      return;
    }
    const currentTs = new Date(samples[indexRef.current].ts).getTime();
    const targetTs = currentTs + seconds * 1000;
    let nearest = indexRef.current;
    let best = Infinity;
    samples.forEach((sample, i) => {
      const d = Math.abs(new Date(sample.ts).getTime() - targetTs);
      if (d < best) {
        best = d;
        nearest = i;
      }
    });
    seekToIndex(nearest);
  }

  function togglePlay() {
    if (!samples.length) {
      return;
    }
    if (!playingRef.current && indexRef.current >= samples.length - 1) {
      seekToIndex(0);
    }
    setPlaying((p) => !p);
  }

  // YouTube-style keyboard shortcuts: Space/K = play/pause, J/L = -10s/+10s,
  // ArrowLeft/Right = -5s/+5s, Home/End = start/end, 0-9 = jump to percent.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)
      ) {
        return;
      }
      switch (e.key) {
        case " ":
        case "k":
        case "K":
          e.preventDefault();
          togglePlay();
          break;
        case "j":
        case "J":
          e.preventDefault();
          seekBySeconds(-SEEK_STEP_SECONDS);
          break;
        case "l":
        case "L":
          e.preventDefault();
          seekBySeconds(SEEK_STEP_SECONDS);
          break;
        case "ArrowLeft":
          e.preventDefault();
          seekBySeconds(-ARROW_STEP_SECONDS);
          break;
        case "ArrowRight":
          e.preventDefault();
          seekBySeconds(ARROW_STEP_SECONDS);
          break;
        case "Home":
          e.preventDefault();
          seekToIndex(0);
          break;
        case "End":
          e.preventDefault();
          seekToIndex(samples.length - 1);
          break;
        default: {
          const n = Number(e.key);
          if (!Number.isNaN(n) && n >= 0 && n <= 9 && samples.length > 1) {
            e.preventDefault();
            const target = Math.round((n / 9) * (samples.length - 1));
            seekToIndex(target);
          }
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [samples.length]);

  // Bump the critical flash whenever the replayed sample sits on a critical event.
  useEffect(() => {
    if (currentEvent && (currentEvent.event_type === "emergency_brake" || currentEvent.event_type === "severe_overspeed")) {
      criticalStampRef.current += 1;
    }
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const elapsedMs = current ? new Date(current.ts).getTime() - timelineStart : 0;
  const fraction = samples.length > 1 ? index / (samples.length - 1) : 0;
  const isCritical = currentEvent?.event_type === "emergency_brake" || currentEvent?.event_type === "severe_overspeed";

  return (
    <View style={styles.root}>
      {/* Vehicle + speed readout */}
      {showVehicle ? (
        <View style={styles.vehicleSection}>
          <View style={styles.vehicleWrap}>
            <Vehicle3DView
              category={category}
              speedMps={current?.speed_mps ?? null}
              longitudinalAccel={motion.longitudinal}
              lateralAccel={motion.lateral}
              verticalAccel={motion.vertical}
              criticalStamp={criticalStampRef.current}
              width={vehicleWidth}
              showHud
              paused={!playing}
              interactive={interactive}
            />
          </View>
          <View style={styles.readoutRow}>
            <View style={styles.readoutMain}>
              <Text style={[styles.speedValue, { color: colors.heading }]}>{speedKmh ?? "--"}</Text>
              <Text style={[styles.speedUnit, { color: colors.muted }]}>km/h</Text>
            </View>
            <View style={styles.readoutDivider} />
            <View style={styles.readoutMetrics}>
              <View style={styles.metricPair}>
                <Text style={[styles.metricValue, { color: colors.text }]}>{motion.longitudinal.toFixed(1)}</Text>
                <Text style={[styles.metricLabel, { color: colors.muted }]}>LONG m/s²</Text>
              </View>
              <View style={styles.metricPair}>
                <Text style={[styles.metricValue, { color: colors.text }]}>{motion.lateral.toFixed(1)}</Text>
                <Text style={[styles.metricLabel, { color: colors.muted }]}>LAT m/s²</Text>
              </View>
            </View>
          </View>
        </View>
      ) : null}

      {/* Speed waveform + scrubber track */}
      <View style={[styles.trackSection, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
        <SpeedWaveform
          samples={samples}
          fraction={fraction}
          currentColor={colors.accentStrong}
          dimColor={colors.line}
        />
        <Pressable
          style={styles.trackPress}
          onPress={(event) => {
            if (trackWidth > 0) {
              seekToFraction(event.nativeEvent.locationX / trackWidth);
            }
          }}
          onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
        >
          {/* Track background */}
          <View style={[styles.trackBg, { backgroundColor: colors.line }]} />
          {/* Filled portion */}
          <View style={[styles.trackFill, { backgroundColor: colors.accentStrong, width: `${fraction * 100}%` }]} />
          {/* Event tick marks */}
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
                hitSlop={10}
              />
            );
          })}
          {/* Playhead */}
          <View
            style={[
              styles.playhead,
              {
                left: `${Math.max(0, Math.min(100, fraction * 100))}%`,
                backgroundColor: colors.accentStrong,
              },
            ]}
          />
        </Pressable>
        {/* Time labels */}
        <View style={styles.timeRow}>
          <Text style={[styles.timeText, { color: colors.heading }]}>{formatElapsed(elapsedMs)}</Text>
          <Text style={[styles.timeSep, { color: colors.muted }]}>/</Text>
          <Text style={[styles.timeText, { color: colors.muted }]}>{formatElapsed(Math.max(0, timelineEnd - timelineStart))}</Text>
        </View>
      </View>

      {/* Transport controls */}
      <View style={styles.controlsRow}>
        <Pressable
          onPress={() => {
            indexRef.current = 0;
            setIndex(0);
            setPlaying(false);
          }}
          style={[styles.controlBtn, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
          accessibilityRole="button"
          accessibilityLabel="Restart"
        >
          <Text style={[styles.controlIcon, { color: colors.muted }]}>{"|"}</Text>
          <Text style={[styles.controlIcon, { color: colors.muted }]}>{"<"}</Text>
        </Pressable>

        <Pressable
          onPress={() => seekBySeconds(-SEEK_STEP_SECONDS)}
          style={[styles.controlBtn, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
          accessibilityRole="button"
          accessibilityLabel="Rewind 10 seconds"
        >
          <Text style={[styles.controlIcon, { color: colors.muted }]}>{"<<"}</Text>
        </Pressable>

        <Pressable
          onPress={togglePlay}
          style={[
            styles.playBtn,
            {
              backgroundColor: isCritical ? colors.highRisk : colors.accentStrong,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={playing ? "Pause" : "Play"}
        >
          <Text style={styles.playIcon}>{playing ? "||" : "\u25B6"}</Text>
        </Pressable>

        <Pressable
          onPress={() => seekBySeconds(SEEK_STEP_SECONDS)}
          style={[styles.controlBtn, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
          accessibilityRole="button"
          accessibilityLabel="Forward 10 seconds"
        >
          <Text style={[styles.controlIcon, { color: colors.muted }]}>{">>"}</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            indexRef.current = samples.length - 1;
            setIndex(samples.length - 1);
            setPlaying(false);
          }}
          style={[styles.controlBtn, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}
          accessibilityRole="button"
          accessibilityLabel="Go to end"
        >
          <Text style={[styles.controlIcon, { color: colors.muted }]}>{">"}</Text>
          <Text style={[styles.controlIcon, { color: colors.muted }]}>{"|"}</Text>
        </Pressable>
      </View>

      {/* Event indicator */}
      {currentEvent ? (
        <View
          style={[
            styles.eventIndicator,
            {
              backgroundColor: isCritical ? "rgba(232,124,124,0.12)" : "rgba(255,183,128,0.12)",
              borderColor: isCritical ? colors.highRisk : colors.caution,
            },
          ]}
        >
          <View style={[styles.eventPip, { backgroundColor: isCritical ? colors.highRisk : colors.caution }]} />
          <Text style={[styles.eventName, { color: colors.heading }]} numberOfLines={1}>
            {currentEvent.event_type.replace(/_/g, " ")}
          </Text>
          <Text style={[styles.eventValue, { color: isCritical ? colors.highRisk : colors.caution }]}>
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
  vehicleSection: {
    gap: spacing.sm,
  },
  vehicleWrap: {
    borderRadius: radius.md,
    overflow: "hidden",
  },
  readoutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  readoutMain: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.xs,
  },
  speedValue: {
    fontSize: 40,
    fontWeight: "800",
    fontFamily: fontFamily.display,
    letterSpacing: -1.5,
    lineHeight: 44,
  },
  speedUnit: {
    fontSize: type.caption,
    fontWeight: "600",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    opacity: 0.7,
  },
  readoutDivider: {
    width: 1,
    height: 28,
    opacity: 0.2,
  },
  readoutMetrics: {
    flexDirection: "row",
    gap: spacing.lg,
  },
  metricPair: {
    gap: 1,
  },
  metricValue: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.display,
    letterSpacing: -0.3,
  },
  metricLabel: {
    fontSize: type.micro,
    fontWeight: "600",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  trackSection: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  trackPress: {
    height: 28,
    justifyContent: "center",
    position: "relative",
  },
  trackBg: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 3,
    borderRadius: 2,
    top: "50%",
    marginTop: -1.5,
  },
  trackFill: {
    position: "absolute",
    left: 0,
    height: 3,
    borderRadius: 2,
    top: "50%",
    marginTop: -1.5,
  },
  eventTick: {
    position: "absolute",
    width: 3,
    height: 16,
    borderRadius: 1.5,
    top: "50%",
    marginTop: -8,
  },
  playhead: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: -6,
    top: "50%",
    marginTop: -6,
    borderWidth: 2,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
    paddingHorizontal: spacing.xs,
  },
  timeText: {
    fontSize: type.caption,
    fontWeight: "700",
    fontFamily: fontFamily.display,
    letterSpacing: 0.3,
  },
  timeSep: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  controlBtn: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 1,
  },
  controlIcon: {
    fontSize: 11,
    fontWeight: "800",
    fontFamily: fontFamily.heading,
    lineHeight: 14,
  },
  playBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  playIcon: {
    fontSize: 18,
    fontWeight: "900",
    color: "#08111C",
    lineHeight: 22,
    marginLeft: 2,
  },
  eventIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm - 2,
  },
  eventPip: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eventName: {
    flex: 1,
    fontSize: type.body - 1,
    fontWeight: "600",
    fontFamily: fontFamily.heading,
    textTransform: "capitalize",
  },
  eventValue: {
    fontSize: type.body,
    fontWeight: "800",
    fontFamily: fontFamily.display,
  },
});
