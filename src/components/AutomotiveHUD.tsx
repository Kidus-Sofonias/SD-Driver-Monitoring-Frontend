import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { fontFamily, type } from "../theme/tokens";
import { Vehicle3DView } from "./Vehicle3DView";

/**
 * AutomotiveHUD — a complete automotive instrument-cluster / HUD component.
 *
 * Renders the 3D driving scene (road, vehicle, distant vehicle, sensor grid)
 * with a full HUD overlay on top: speed, time, temperature, circular telemetry
 * module (speed limit, battery, distance, efficiency), range indicator, READY
 * status, PRND gear indicator, and a mini navigation map.
 *
 * Matches the reference image: dark navy background, luminous cyan/blue
 * interface elements, white typography, premium automotive HUD aesthetic.
 */

export type AutomotiveHUDData = {
  speed: number;
  speedUnit?: string;
  speedLimit?: number;
  battery?: number;
  range?: number;
  distance?: number;
  efficiency?: number;
  temperature?: number;
  gear?: string;
  category?: string | null;
  speedMps?: number | null;
  longitudinalAccel?: number | null;
  lateralAccel?: number | null;
  verticalAccel?: number | null;
  criticalStamp?: number;
  interactive?: boolean;
  paused?: boolean;
  width?: number;
  height?: number;
};

/* ── Colors ────────────────────────────────────────────────────── */
const C = {
  bg: "#020812",
  text: "#F2F6FA",
  textDim: "#8899AA",
  cyan: "#39D9FF",
  blue: "#39A9FF",
  deepBlue: "#0A4D9B",
  green: "#35F06A",
  red: "#E82D3D",
  panelBg: "rgba(6,16,26,0.65)",
  panelBorder: "rgba(57,169,255,0.25)",
  glowCyan: "rgba(57,217,255,0.3)",
  glowBlue: "rgba(57,169,255,0.15)",
};

/* ── Main Component ────────────────────────────────────────────── */

export function AutomotiveHUD({
  speed,
  speedUnit = "mph",
  speedLimit = 65,
  battery = 70,
  range = 354,
  distance = 427,
  efficiency = 3.2,
  temperature = 75.2,
  gear = "D",
  category,
  speedMps,
  longitudinalAccel,
  lateralAccel,
  verticalAccel,
  criticalStamp,
  interactive = false,
  paused = false,
  width: propWidth,
  height: propHeight,
}: AutomotiveHUDData) {
  const width = propWidth ?? 1000;
  const height = propHeight ?? Math.round(width * 0.5625);
  const [time, setTime] = useState(formatTime());

  useEffect(() => {
    const timer = setInterval(() => setTime(formatTime()), 10000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={[styles.container, { width, height }]}>
      {/* 3D Scene */}
      <Vehicle3DView
        category={category}
        speedMps={speedMps}
        longitudinalAccel={longitudinalAccel}
        lateralAccel={lateralAccel}
        verticalAccel={verticalAccel}
        criticalStamp={criticalStamp}
        width={width}
        height={height}
        showHud
        paused={paused}
        interactive={interactive}
      />

      {/* HUD Overlay — absolutely positioned over the 3D scene */}
      <View style={styles.overlay} pointerEvents="none">
        {/* ── Top-left: Time ── */}
        <View style={[styles.topLeft]}>
          <Text style={styles.timeText}>{time}</Text>
        </View>

        {/* ── Top-right: Temperature ── */}
        <View style={[styles.topRight]}>
          <Text style={styles.tempText}>{temperature.toFixed(1)}°F</Text>
        </View>

        {/* ── Center-top: Speed + Driver Assist Icon ── */}
        <View style={[styles.speedCenter]}>
          <View style={styles.speedRow}>
            <SteeringIcon />
            <View style={styles.speedValueWrap}>
              <Text style={styles.speedValue}>{speed}</Text>
              <Text style={styles.speedUnit}>{speedUnit}</Text>
            </View>
          </View>
        </View>

        {/* ── Left: Mini Navigation Map ── */}
        <View style={[styles.navMapContainer]}>
          <NavMapOverlay />
          <Text style={styles.streetLabel}>Park House</Text>
          <View style={styles.scanLine} />
        </View>

        {/* ── Right: Circular Telemetry HUD ── */}
        <View style={[styles.circularHudContainer]}>
          <CircularTelemetryHUD
            speedLimit={speedLimit}
            battery={battery}
            distance={distance}
            efficiency={efficiency}
          />
        </View>

        {/* ── Bottom-left: Range + READY ── */}
        <View style={[styles.bottomLeft]}>
          <View style={styles.rangeRow}>
            <BatteryIcon />
            <Text style={styles.rangeValue}>{range} mi</Text>
          </View>
          <View style={styles.readyBadge}>
            <Text style={styles.readyText}>READY</Text>
          </View>
        </View>

        {/* ── Bottom-right: PRND ── */}
        <View style={[styles.bottomRight]}>
          <View style={styles.prndRow}>
            {["P", "R", "N", "D"].map((g) => (
              <Text
                key={g}
                style={[styles.prndLetter, g === gear && styles.prndActive]}
              >
                {g}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

/* ── Steering Wheel Icon (driver assistance) ── */

function SteeringIcon() {
  return (
    <View style={styles.steeringIcon}>
      <View style={styles.steeringOuter}>
        <View style={styles.steeringInner} />
        <View style={styles.steeringSpokeH} />
        <View style={styles.steeringSpokeV} />
      </View>
    </View>
  );
}

/* ── Battery Icon ── */

function BatteryIcon() {
  return (
    <View style={styles.batteryIcon}>
      <View style={styles.batteryBody}>
        <View style={[styles.batteryFill, { width: "70%" }]} />
      </View>
      <View style={styles.batteryTerminal} />
    </View>
  );
}

/* ── Mini Navigation Map ── */

function NavMapOverlay() {
  return (
    <View style={styles.navMapInner}>
      {/* Simplified road path */}
      <View style={styles.navRoad}>
        <View style={styles.navRoadLine} />
      </View>
      {/* Grid lines */}
      {[0.2, 0.4, 0.6, 0.8].map((p) => (
        <View key={p} style={[styles.navGridH, { top: `${p * 100}%` }]} />
      ))}
      {[0.3, 0.5, 0.7].map((p) => (
        <View key={p} style={[styles.navGridV, { left: `${p * 100}%` }]} />
      ))}
    </View>
  );
}

/* ── Circular Telemetry HUD ── */

function CircularTelemetryHUD({
  speedLimit,
  battery,
  distance,
  efficiency,
}: {
  speedLimit: number;
  battery: number;
  distance: number;
  efficiency: number;
}) {
  const circumference = 2 * Math.PI * 140;
  const batteryArc = (battery / 100) * circumference;

  return (
    <View style={styles.circularHud}>
      {/* Outer ring — multiple layers for glow */}
      <View style={styles.ringOuter}>
        <View style={styles.ringInner}>
          <View style={styles.circularContent}>
            {/* Speed Limit */}
            <Text style={styles.circularLabel}>Speed limit</Text>
            <View style={styles.speedLimitBox}>
              <Text style={styles.speedLimitValue}>{speedLimit}</Text>
              <Text style={styles.speedLimitUnit}>mph</Text>
            </View>

            {/* Battery */}
            <View style={styles.batterySection}>
              <View style={styles.circularBatteryIcon}>
                <View style={styles.circularBatteryBody}>
                  <View style={[styles.circularBatteryFill, { height: `${battery}%` }]} />
                </View>
                <View style={styles.circularBatteryTerminal} />
              </View>
              <Text style={styles.batteryPercent}>{battery}%</Text>
            </View>

            {/* Distance */}
            <View style={styles.circularDataRow}>
              <Text style={styles.circularDataLabel}>Distance</Text>
              <Text style={styles.circularDataValue}>{distance} mi</Text>
            </View>

            {/* Efficiency */}
            <View style={styles.circularDataRow}>
              <Text style={styles.circularDataLabel}>Average</Text>
              <Text style={styles.circularDataValue}>{efficiency} mi/kWh</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

/* ── Helpers ── */

function formatTime(): string {
  const now = new Date();
  let h = now.getHours();
  const m = now.getMinutes().toString().padStart(2, "0");
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

/* ── Styles ────────────────────────────────────────────────────── */

const FONT = fontFamily.display;

const styles = StyleSheet.create({
  container: {
    position: "relative",
    overflow: "hidden",
    borderRadius: 10,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 10,
  },

  /* Time — top-left */
  topLeft: {
    position: "absolute",
    left: "5%",
    top: "8%",
  },
  timeText: {
    fontSize: 22,
    fontWeight: "300",
    color: C.text,
    fontFamily: FONT,
    letterSpacing: 0.5,
  },

  /* Temperature — top-right */
  topRight: {
    position: "absolute",
    right: "5%",
    top: "8%",
  },
  tempText: {
    fontSize: 20,
    fontWeight: "300",
    color: C.text,
    fontFamily: FONT,
    letterSpacing: 0.5,
  },

  /* Speed — center-top */
  speedCenter: {
    position: "absolute",
    alignSelf: "center",
    top: "14%",
    alignItems: "center",
  },
  speedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  speedValueWrap: {
    alignItems: "center",
  },
  speedValue: {
    fontSize: 52,
    fontWeight: "200",
    color: C.text,
    fontFamily: FONT,
    lineHeight: 54,
    textShadowColor: C.glowCyan,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  speedUnit: {
    fontSize: 14,
    fontWeight: "400",
    color: C.textDim,
    fontFamily: FONT,
    letterSpacing: 1,
    marginTop: -2,
  },

  /* Steering icon */
  steeringIcon: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  steeringOuter: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: "rgba(57,217,255,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  steeringInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: C.cyan,
    position: "absolute",
  },
  steeringSpokeH: {
    position: "absolute",
    width: 18,
    height: 1.5,
    backgroundColor: "rgba(57,217,255,0.4)",
  },
  steeringSpokeV: {
    position: "absolute",
    width: 1.5,
    height: 14,
    backgroundColor: "rgba(57,217,255,0.4)",
  },

  /* Nav Map — left side */
  navMapContainer: {
    position: "absolute",
    left: "2%",
    top: "30%",
    width: "15%",
    height: "40%",
    borderRadius: 4,
    overflow: "hidden",
  },
  navMapInner: {
    flex: 1,
    backgroundColor: C.panelBg,
    borderWidth: 0.5,
    borderColor: C.panelBorder,
    borderRadius: 4,
    overflow: "hidden",
  },
  navRoad: {
    position: "absolute",
    left: "45%",
    top: 0,
    bottom: 0,
    width: "10%",
  },
  navRoadLine: {
    flex: 1,
    width: 2,
    backgroundColor: C.cyan,
    opacity: 0.5,
    alignSelf: "center",
  },
  navGridH: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 0.5,
    backgroundColor: C.deepBlue,
    opacity: 0.3,
  },
  navGridV: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 0.5,
    backgroundColor: C.deepBlue,
    opacity: 0.3,
  },
  streetLabel: {
    position: "absolute",
    left: "8%",
    top: "35%",
    fontSize: 8,
    color: C.textDim,
    fontFamily: FONT,
    letterSpacing: 0.3,
    transform: [{ rotate: "-90deg" }],
    opacity: 0.6,
  },
  scanLine: {
    position: "absolute",
    left: "30%",
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: C.cyan,
    opacity: 0.25,
    shadowColor: C.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },

  /* Circular HUD — right side */
  circularHudContainer: {
    position: "absolute",
    right: "2%",
    top: "18%",
    width: "28%",
    height: "64%",
    alignItems: "center",
    justifyContent: "center",
  },
  circularHud: {
    width: "100%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  ringOuter: {
    width: "92%",
    height: "92%",
    borderRadius: 999,
    borderWidth: 2,
    borderColor: C.blue,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: C.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  ringInner: {
    width: "94%",
    height: "94%",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(57,169,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  circularContent: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 6,
  },
  circularLabel: {
    fontSize: 9,
    fontWeight: "400",
    color: C.textDim,
    fontFamily: FONT,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  speedLimitBox: {
    backgroundColor: "rgba(20,30,40,0.7)",
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: "rgba(57,169,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: "center",
  },
  speedLimitValue: {
    fontSize: 22,
    fontWeight: "300",
    color: C.text,
    fontFamily: FONT,
  },
  speedLimitUnit: {
    fontSize: 8,
    fontWeight: "400",
    color: C.textDim,
    fontFamily: FONT,
    letterSpacing: 0.5,
  },
  batterySection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  circularBatteryIcon: {
    alignItems: "center",
  },
  circularBatteryBody: {
    width: 14,
    height: 28,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: C.textDim,
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  circularBatteryFill: {
    backgroundColor: C.green,
    width: "100%",
    borderRadius: 1,
  },
  circularBatteryTerminal: {
    width: 6,
    height: 2,
    backgroundColor: C.textDim,
    borderRadius: 1,
    marginTop: 1,
  },
  batteryPercent: {
    fontSize: 18,
    fontWeight: "300",
    color: C.green,
    fontFamily: FONT,
  },
  circularDataRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "80%",
    marginTop: 2,
  },
  circularDataLabel: {
    fontSize: 9,
    fontWeight: "400",
    color: C.textDim,
    fontFamily: FONT,
    letterSpacing: 0.3,
  },
  circularDataValue: {
    fontSize: 13,
    fontWeight: "300",
    color: C.text,
    fontFamily: FONT,
  },

  /* Bottom-left: Range + READY */
  bottomLeft: {
    position: "absolute",
    left: "5%",
    bottom: "8%",
    gap: 6,
  },
  rangeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  batteryIcon: {
    flexDirection: "row",
    alignItems: "center",
  },
  batteryBody: {
    width: 18,
    height: 9,
    borderRadius: 1.5,
    borderWidth: 1,
    borderColor: C.textDim,
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  batteryFill: {
    backgroundColor: C.green,
    height: "100%",
    borderRadius: 0.5,
  },
  batteryTerminal: {
    width: 2,
    height: 4,
    backgroundColor: C.textDim,
    borderRadius: 0.5,
    marginLeft: 1,
  },
  rangeValue: {
    fontSize: 14,
    fontWeight: "400",
    color: C.text,
    fontFamily: FONT,
  },
  readyBadge: {
    borderWidth: 1,
    borderColor: C.green,
    borderRadius: 3,
    paddingHorizontal: 12,
    paddingVertical: 3,
    alignSelf: "flex-start",
    shadowColor: C.green,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  readyText: {
    fontSize: 12,
    fontWeight: "600",
    color: C.green,
    fontFamily: FONT,
    letterSpacing: 2,
  },

  /* Bottom-right: PRND */
  bottomRight: {
    position: "absolute",
    right: "5%",
    bottom: "8%",
  },
  prndRow: {
    flexDirection: "row",
    gap: 16,
  },
  prndLetter: {
    fontSize: 18,
    fontWeight: "200",
    color: "rgba(170,183,196,0.4)",
    fontFamily: FONT,
    letterSpacing: 4,
  },
  prndActive: {
    color: C.text,
    fontWeight: "400",
    textShadowColor: C.glowCyan,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 4,
  },
});
