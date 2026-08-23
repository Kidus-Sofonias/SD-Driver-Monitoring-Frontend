import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { fontFamily, type } from "../theme/tokens";
import type { WeatherPayload } from "../types/api";

/**
 * TripHUDOverlay — lightweight HUD overlay positioned on top of the 3D view.
 *
 * Shows: speed (large), acceleration bars, time, and weather.
 * Styled as a dark perception/LiDAR HUD with cyan accents.
 */

type Props = {
  speedMps: number | null;
  longitudinalAccel?: number | null;
  lateralAccel?: number | null;
  weather?: WeatherPayload | null;
  time?: string;
};

export function TripHUDOverlay({
  speedMps,
  longitudinalAccel,
  lateralAccel,
  weather,
  time,
}: Props) {
  const speedKmh = speedMps != null ? Math.max(0, Math.round(speedMps * 3.6)) : null;
  const longG = longitudinalAccel != null ? longitudinalAccel / 9.81 : 0;
  const latG = lateralAccel != null ? lateralAccel / 9.81 : 0;

  return (
    <View style={styles.overlay} pointerEvents="none">
      {/* Top-left: Time */}
      {time ? (
        <View style={styles.topLeft}>
          <Text style={styles.timeText}>{time}</Text>
        </View>
      ) : null}

      {/* Center: Speed */}
      <View style={styles.center}>
        <Text style={styles.speedValue}>{speedKmh ?? "--"}</Text>
        <Text style={styles.speedUnit}>km/h</Text>
      </View>

      {/* Bottom-left: Acceleration bars */}
      <View style={styles.bottomLeft}>
        <AccelBar label="LONG" value={longG} max={1.0} />
        <AccelBar label="LAT" value={latG} max={1.0} />
      </View>

      {/* Bottom-right: Weather */}
      {weather?.current ? (
        <View style={styles.bottomRight}>
          {weather.current.weather_label ? (
            <Text style={styles.weatherLabel}>{weather.current.weather_label}</Text>
          ) : null}
          {weather.current.temp_c != null ? (
            <Text style={styles.weatherTemp}>{Math.round(weather.current.temp_c)}°C</Text>
          ) : null}
          {weather.current.wind_kph != null ? (
            <Text style={styles.weatherDetail}>Wind {Math.round(weather.current.wind_kph)} km/h</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/* ── Acceleration Bar ── */

function AccelBar({
  label,
  value,
  max,
}: {
  label: string;
  value: number;
  max: number;
}) {
  const clamped = Math.max(-max, Math.min(max, value));
  const pct = Math.abs(clamped) / max;
  const isPositive = clamped >= 0;

  return (
    <View style={styles.accelRow}>
      <Text style={styles.accelLabel}>{label}</Text>
      <View style={styles.accelTrack}>
        {/* Centre line */}
        <View style={styles.accelCentre} />
        {/* Fill from centre */}
        <View
          style={[
            styles.accelFill,
            {
              width: `${pct * 50}%`,
              left: isPositive ? "50%" : undefined,
              right: isPositive ? undefined : "50%",
              backgroundColor:
                label === "LONG"
                  ? pct > 0.6
                    ? "#FF6B6B"
                    : pct > 0.3
                      ? "#FFB780"
                      : "#39A9FF"
                  : pct > 0.5
                    ? "#FFB780"
                    : "#39D9FF",
            },
          ]}
        />
      </View>
      <Text style={styles.accelValue}>{clamped.toFixed(2)}g</Text>
    </View>
  );
}

/* ── Styles ── */

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5,
    justifyContent: "space-between",
    padding: 12,
  },
  topLeft: {
    alignSelf: "flex-start",
  },
  timeText: {
    fontSize: 16,
    fontWeight: "300",
    color: "rgba(242,246,250,0.8)",
    fontFamily: fontFamily.display,
    letterSpacing: 0.5,
  },
  center: {
    alignItems: "center",
    marginTop: -20,
  },
  speedValue: {
    fontSize: 48,
    fontWeight: "200",
    color: "#F2F6FA",
    fontFamily: fontFamily.display,
    lineHeight: 50,
    textShadowColor: "rgba(57,217,255,0.3)",
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  speedUnit: {
    fontSize: 12,
    fontWeight: "400",
    color: "rgba(57,217,255,0.7)",
    fontFamily: fontFamily.heading,
    letterSpacing: 1.5,
    marginTop: -4,
  },
  bottomLeft: {
    alignSelf: "flex-start",
    gap: 6,
  },
  accelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  accelLabel: {
    fontSize: 9,
    fontWeight: "600",
    color: "rgba(57,169,255,0.6)",
    fontFamily: fontFamily.heading,
    letterSpacing: 1,
    width: 32,
  },
  accelTrack: {
    width: 80,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 2,
    position: "relative",
    overflow: "hidden",
  },
  accelCentre: {
    position: "absolute",
    left: "50%",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  accelFill: {
    position: "absolute",
    top: 0,
    height: "100%",
    borderRadius: 2,
  },
  accelValue: {
    fontSize: 10,
    fontWeight: "400",
    color: "rgba(242,246,250,0.6)",
    fontFamily: fontFamily.display,
    width: 40,
    textAlign: "right",
  },
  bottomRight: {
    alignSelf: "flex-end",
    alignItems: "flex-end",
    gap: 1,
  },
  weatherLabel: {
    fontSize: 11,
    fontWeight: "400",
    color: "rgba(57,217,255,0.8)",
    fontFamily: fontFamily.heading,
  },
  weatherTemp: {
    fontSize: 16,
    fontWeight: "300",
    color: "rgba(242,246,250,0.8)",
    fontFamily: fontFamily.display,
  },
  weatherDetail: {
    fontSize: 9,
    fontWeight: "400",
    color: "rgba(136,153,170,0.7)",
    fontFamily: fontFamily.body,
  },
});
