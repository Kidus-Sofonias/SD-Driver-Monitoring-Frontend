import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

import { useThemeColors } from "../theme/useTheme";

/**
 * VehicleVisualization — physics-inspired 3D vehicle driven by live sensor
 * telemetry (Phase 4/6 engine, now shared by driver, admin fleet and replay).
 *
 * The vehicle is drawn as an SVG side profile with a fixed 3/4 perspective
 * stance (rotateY). Live motion is a small critically-damped spring model:
 *   - pitch  ← longitudinal acceleration  (braking dives the nose, launch squats)
 *   - roll   ← signed lateral acceleration (speed * yaw-rate, as the detector reads)
 *   - bounce ← vertical acceleration minus gravity (bumps / rough road)
 *   - wheels ← speed (spin) and lateral (steer)
 * The BODY group bobs and pitches over the WHEEL group, which stays pinned to
 * the road — i.e. suspension travel, not vehicle translation. Heavier classes
 * (bus, truck, tractor-trailer) get softer springs and larger geometry so the
 * same signal reads differently, matching the backend's vehicle-tuned config.
 *
 * Uses only transform + SVG, so it renders identically on web and native.
 */

export type VehicleCategory = string | null | undefined;

type VehicleShape = {
  length: number;
  bodyH: number;
  cabinX: number;
  cabinW: number;
  cabinH: number;
  wheelR: number;
  clearance: number;
  /** rear axle offset from the left edge of the body (pitch pivot). */
  rearAxleX: number;
  /** body style variant. */
  style: "car" | "pickup" | "box" | "bus" | "truck" | "trailer";
};

// Geometry is in viewBox units (260 x 150, ground at y=126). These are
// curated proportions per class — a bus is long and tall, a pickup has a bed,
// a tractor-trailer is a cab + a long box. Wheel radius and clearance grow
// with the class so heavy vehicles visibly sit higher and roll softer.
const GROUND_Y = 126;
const VB_W = 260;
const VB_H = 150;

const VEHICLE_SHAPES: Record<string, VehicleShape> = {
  sedan: { length: 196, bodyH: 26, cabinX: 96, cabinW: 84, cabinH: 26, wheelR: 15, clearance: 6, rearAxleX: 166, style: "car" },
  other: { length: 196, bodyH: 26, cabinX: 96, cabinW: 84, cabinH: 26, wheelR: 15, clearance: 6, rearAxleX: 166, style: "car" },
  suv: { length: 202, bodyH: 34, cabinX: 84, cabinW: 104, cabinH: 30, wheelR: 17, clearance: 9, rearAxleX: 172, style: "car" },
  pickup: { length: 208, bodyH: 26, cabinX: 40, cabinW: 64, cabinH: 30, wheelR: 17, clearance: 9, rearAxleX: 170, style: "pickup" },
  van: { length: 200, bodyH: 46, cabinX: 36, cabinW: 134, cabinH: 0, wheelR: 15, clearance: 6, rearAxleX: 168, style: "box" },
  bus: { length: 218, bodyH: 54, cabinX: 34, cabinW: 152, cabinH: 0, wheelR: 17, clearance: 8, rearAxleX: 176, style: "bus" },
  heavy_truck: { length: 214, bodyH: 30, cabinX: 36, cabinW: 58, cabinH: 40, wheelR: 17, clearance: 10, rearAxleX: 120, style: "truck" },
  tractor_trailer: { length: 232, bodyH: 30, cabinX: 32, cabinW: 56, cabinH: 40, wheelR: 17, clearance: 10, rearAxleX: 118, style: "trailer" },
};

const SHAPE_FALLBACK: VehicleShape = VEHICLE_SHAPES.sedan;

// Spring tuning per class: heavier vehicles have slower, softer suspension.
const SPRING_TUNING: Record<string, { rate: number; pitchGain: number; rollGain: number; bounceGain: number; maxPitch: number; maxRoll: number; maxBounce: number }> = {
  sedan: { rate: 7.0, pitchGain: 3.6, rollGain: 3.2, bounceGain: 9.0, maxPitch: 10, maxRoll: 9, maxBounce: 7 },
  other: { rate: 7.0, pitchGain: 3.6, rollGain: 3.2, bounceGain: 9.0, maxPitch: 10, maxRoll: 9, maxBounce: 7 },
  suv: { rate: 5.6, pitchGain: 3.0, rollGain: 2.7, bounceGain: 7.5, maxPitch: 9, maxRoll: 8, maxBounce: 6 },
  pickup: { rate: 5.2, pitchGain: 2.9, rollGain: 2.6, bounceGain: 7.0, maxPitch: 9, maxRoll: 8, maxBounce: 6 },
  van: { rate: 4.6, pitchGain: 2.6, rollGain: 2.4, bounceGain: 6.0, maxPitch: 8, maxRoll: 7, maxBounce: 5 },
  bus: { rate: 3.2, pitchGain: 2.0, rollGain: 1.9, bounceGain: 4.5, maxPitch: 6, maxRoll: 6, maxBounce: 4 },
  heavy_truck: { rate: 2.8, pitchGain: 1.8, rollGain: 1.7, bounceGain: 4.0, maxPitch: 6, maxRoll: 5, maxBounce: 4 },
  tractor_trailer: { rate: 2.4, pitchGain: 1.6, rollGain: 1.5, bounceGain: 3.6, maxPitch: 5, maxRoll: 5, maxBounce: 3.5 },
};

const TUNING_FALLBACK = SPRING_TUNING.sedan;

const WHEEL_DEG_PER_MPS = 2.2; // wheel spin rate for 1 m/s
const RADAR_SWEEP_DEG_S = 40;

type Props = {
  /** Vehicle category key (sedan | suv | pickup | van | bus | heavy_truck | tractor_trailer). */
  category?: VehicleCategory;
  speedMps?: number | null;
  /** Signed longitudinal acceleration, m/s^2 (negative = braking). */
  longitudinalAccel?: number | null;
  /** Signed lateral acceleration proxy, m/s^2 (speed * yaw-rate). */
  lateralAccel?: number | null;
  /** Dynamic vertical acceleration (az - g), m/s^2. */
  verticalAccel?: number | null;
  /** Bump this counter to trigger the red critical-event flash (emergency brake / accident). */
  criticalStamp?: number;
  /** Render width in px (SVG scales to fit). */
  width?: number;
  /** Automotive HUD extras: radar sweep, speed lines, ground grid. */
  showHud?: boolean;
  /** Freeze the simulation (replay while paused). */
  paused?: boolean;
};

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value));
}

function spring(current: number, target: number, rate: number, dt: number) {
  // Critically-damped convergence: value approaches target exponentially.
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

export function VehicleVisualization({
  category,
  speedMps = null,
  longitudinalAccel = null,
  lateralAccel = null,
  verticalAccel = null,
  criticalStamp = 0,
  width = 320,
  showHud = true,
  paused = false,
}: Props) {
  const colors = useThemeColors();
  const shape = VEHICLE_SHAPES[category ?? ""] ?? SHAPE_FALLBACK;
  const tuning = SPRING_TUNING[category ?? ""] ?? TUNING_FALLBACK;

  const sim = useRef({
    pitch: 0,
    roll: 0,
    bounce: 0,
    wheelRot: 0,
    steer: 0,
    radarAngle: 0,
    speedLines: 0,
    flash: 0,
    lastCritical: criticalStamp,
    lastTime: 0,
  });
  const [, setTick] = useState(0);

  // Drive the spring simulation on every animation frame.
  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;

      const s = sim.current;
      if (!paused) {
        // Inputs → targets. Braking (negative long accel) dives the nose.
        const speed = speedMps ?? 0;
        const pitchTarget = clamp(-(longitudinalAccel ?? 0) * tuning.pitchGain, -tuning.maxPitch, tuning.maxPitch);
        const rollTarget = clamp((lateralAccel ?? 0) * tuning.rollGain, -tuning.maxRoll, tuning.maxRoll);
        const bounceTarget = clamp((verticalAccel ?? 0) * tuning.bounceGain, -tuning.maxBounce, tuning.maxBounce);
        s.pitch = spring(s.pitch, pitchTarget, tuning.rate, dt);
        s.roll = spring(s.roll, rollTarget, tuning.rate * 0.85, dt);
        s.bounce = spring(s.bounce, bounceTarget, tuning.rate * 1.6, dt);
        s.wheelRot += speed * WHEEL_DEG_PER_MPS * dt;
        s.steer = spring(s.steer, clamp((lateralAccel ?? 0) * 4, -12, 12), 5, dt);
        s.speedLines += speed * dt * 14;
        s.radarAngle = (s.radarAngle + RADAR_SWEEP_DEG_S * dt) % 360;

        // Critical-event flash decays over ~0.8 s.
        if (criticalStamp !== s.lastCritical) {
          s.lastCritical = criticalStamp;
          s.flash = 1;
        }
        s.flash = Math.max(0, s.flash - dt * 1.6);
      }
      setTick((t) => t + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, category, criticalStamp]);

  const s = sim.current;

  // Geometry resolved against the ground line.
  const bodyBottomY = GROUND_Y - shape.wheelR - shape.clearance + 2;
  const bodyTopY = bodyBottomY - shape.bodyH;
  const bodyLeftX = (VB_W - shape.length) / 2;
  const cabinTopY = bodyTopY - (styleCabinHeight(shape) > 0 ? shape.cabinH : 0);
  const wheelCenterY = GROUND_Y - shape.wheelR;
  const frontWheelX = bodyLeftX + shape.length - shape.rearAxleX + shape.wheelR + 6;
  const rearWheelX = bodyLeftX + shape.rearAxleX - shape.wheelR - 6;
  const scale = width / VB_W;
  const height = VB_H * scale;

  const bodyFill = colors.panelRaised;
  const bodyStroke = colors.line;
  const accent = colors.accentStrong;
  const hazard = colors.highRisk;

  return (
    <View style={[styles.wrap, { width, height }]}>
      <Svg width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
        <Defs>
          <LinearGradient id="vv-body" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.panelRaised} />
            <Stop offset="1" stopColor={colors.darkSurface} />
          </LinearGradient>
          <LinearGradient id="vv-glass" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#123650" />
            <Stop offset="1" stopColor="#0A2238" />
          </LinearGradient>
        </Defs>

        {/* Ground shadow — widens slightly with bounce height. */}
        <Ellipse
          cx={VB_W / 2}
          cy={GROUND_Y + 3}
          rx={shape.length * 0.55}
          ry={5}
          fill="rgba(0,0,0,0.55)"
          opacity={0.9 - s.bounce * 0.05}
        />

        {/* HUD extras */}
        {showHud ? (
          <G>
            {/* Ground speed lines */}
            {speedMps !== null && speedMps !== undefined && speedMps > 2
              ? [0, 1, 2, 3, 4, 5].map((i) => {
                  const offset = (s.speedLines + i * 34) % 170;
                  return (
                    <Line
                      key={i}
                      x1={-30 + offset}
                      y1={GROUND_Y + 10}
                      x2={-30 + offset + 22}
                      y2={GROUND_Y + 10}
                      stroke={colors.line}
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                  );
                })
              : null}
            {/* Radar sweep (top-right) */}
            <G transform={`translate(${VB_W - 46}, 22)`}>
              <Circle r={18} fill="rgba(125,211,252,0.05)" stroke={colors.line} strokeWidth={1} />
              <Circle r={12} fill="none" stroke={colors.line} strokeWidth={0.75} />
              <Circle r={6} fill="none" stroke={colors.line} strokeWidth={0.5} />
              <G transform={[{ rotate: `${s.radarAngle}deg` }]}>
                <Path d="M0 0 L16 0 A16 16 0 0 1 11.3 11.3 Z" fill="rgba(125,211,252,0.18)" />
                <Line x1={0} y1={0} x2={17} y2={0} stroke={accent} strokeWidth={1} />
              </G>
            </G>
          </G>
        ) : null}

        {/* Critical-event flash ring */}
        {s.flash > 0.02 ? (
          <Ellipse
            cx={VB_W / 2}
            cy={GROUND_Y - 4}
            rx={shape.length * 0.62 * (1 + (1 - s.flash) * 0.25)}
            ry={26 * (1 + (1 - s.flash) * 0.25)}
            fill="none"
            stroke={hazard}
            strokeWidth={2}
            opacity={s.flash * 0.9}
          />
        ) : null}

        {/* Wheels — pinned to the road (suspension travel is on the body). */}
        <G>
          {[rearWheelX, frontWheelX].map((wx, i) => (
            <G key={i} transform={`translate(${wx}, ${wheelCenterY})`}>
              <Circle r={shape.wheelR} fill="#0A1522" stroke={colors.line} strokeWidth={2} />
              <Circle r={shape.wheelR - 4} fill="none" stroke="#27435F" strokeWidth={1.5} />
              <G transform={[{ rotate: `${i === 0 ? s.wheelRot : s.wheelRot + s.steer * 6}deg` }]}>
                <Line x1={-shape.wheelR + 3} y1={0} x2={shape.wheelR - 3} y2={0} stroke="#27435F" strokeWidth={1.5} />
                <Line x1={0} y1={-shape.wheelR + 3} x2={0} y2={shape.wheelR - 3} stroke="#27435F" strokeWidth={1.5} />
              </G>
              <Circle r={2.5} fill={accent} opacity={0.9} />
            </G>
          ))}
        </G>

        {/* Body — bobs and pitches over the wheels (suspension). */}
        <G
          transform={[
            { perspective: 900 },
            { rotateY: "14deg" },
            { rotateX: `${s.pitch}deg` },
            { rotateZ: `${s.roll}deg` },
            { translateY: -s.bounce },
          ].join(" ")}
        >
          <VehicleBody
            shape={shape}
            bodyLeftX={bodyLeftX}
            bodyTopY={bodyTopY}
            bodyBottomY={bodyBottomY}
            bodyFill={colors.panelRaised}
            bodyStroke={colors.line}
            accent={accent}
            glassFill="#123650"
            hazard={hazard}
          />
        </G>

        {/* HUD bracket under the vehicle */}
        {showHud ? (
          <G>
            <Line x1={18} y1={GROUND_Y + 16} x2={VB_W - 18} y2={GROUND_Y + 16} stroke={colors.line} strokeWidth={0.75} opacity={0.5} />
            <Line x1={18} y1={GROUND_Y + 12} x2={18} y2={GROUND_Y + 20} stroke={colors.line} strokeWidth={0.75} opacity={0.5} />
            <Line x1={VB_W - 18} y1={GROUND_Y + 12} x2={VB_W - 18} y2={GROUND_Y + 20} stroke={colors.line} strokeWidth={0.75} opacity={0.5} />
          </G>
        ) : null}
      </Svg>
    </View>
  );
}

function styleCabinHeight(shape: VehicleShape) {
  return shape.style === "car" || shape.style === "pickup" || shape.style === "truck" || shape.style === "trailer" ? shape.cabinH : 0;
}

function VehicleBody({
  shape,
  bodyLeftX,
  bodyTopY,
  bodyBottomY,
  bodyFill,
  bodyStroke,
  accent,
  glassFill,
  hazard,
}: {
  shape: VehicleShape;
  bodyLeftX: number;
  bodyTopY: number;
  bodyBottomY: number;
  bodyFill: string;
  bodyStroke: string;
  accent: string;
  glassFill: string;
  hazard: string;
}) {
  const wheelR = shape.wheelR;
  const cabinX = bodyLeftX + shape.cabinX;
  const cabinW = shape.cabinW;
  const cabinTopY = bodyTopY - shape.cabinH;
  const rear = bodyLeftX + shape.length;

  const bodyCommon = {
    fill: bodyFill,
    stroke: bodyStroke,
    strokeWidth: 1.5,
  } as const;

  return (
    <G>
      {/* Underbody sill */}
      <Rect
        x={bodyLeftX + 4}
        y={bodyBottomY - 5}
        width={shape.length - 8}
        height={5}
        rx={2.5}
        fill="#060E18"
        stroke="#0E1C2C"
        strokeWidth={1}
      />

      {shape.style === "car" ? (
        <>
          {/* Main body */}
          <Path
            d={`M ${bodyLeftX + 10} ${bodyBottomY} L ${bodyLeftX + 14} ${bodyTopY + 6} Q ${bodyLeftX + 18} ${bodyTopY} ${bodyLeftX + 24} ${bodyTopY} L ${rear - 26} ${bodyTopY} Q ${rear - 20} ${bodyTopY} ${rear - 16} ${bodyTopY + 8} L ${rear - 10} ${bodyBottomY} Z`}
            {...bodyCommon}
          />
          {/* Cabin */}
          <Path
            d={`M ${cabinX} ${bodyTopY} L ${cabinX + 12} ${cabinTopY + 8} Q ${cabinX + 16} ${cabinTopY} ${cabinX + 22} ${cabinTopY} L ${cabinX + cabinW - 16} ${cabinTopY} Q ${cabinX + cabinW - 10} ${cabinTopY} ${cabinX + cabinW - 4} ${bodyTopY} Z`}
            {...bodyCommon}
          />
          {/* Windows */}
          <Path
            d={`M ${cabinX + 8} ${bodyTopY - 2} L ${cabinX + 16} ${cabinTopY + 8} L ${cabinX + 26} ${cabinTopY + 8} L ${cabinX + 26} ${bodyTopY - 2} Z`}
            fill={glassFill}
            stroke="#0A2238"
            strokeWidth={0.75}
          />
          <Path
            d={`M ${cabinX + cabinW - 28} ${bodyTopY - 2} L ${cabinX + cabinW - 28} ${cabinTopY + 8} L ${cabinX + cabinW - 12} ${cabinTopY + 8} L ${cabinX + cabinW - 6} ${bodyTopY - 2} Z`}
            fill={glassFill}
            stroke="#0A2238"
            strokeWidth={0.75}
          />
          {/* Headlight + taillight */}
          <Circle cx={rear - 12} cy={bodyBottomY - 8} r={2.2} fill={accent} />
          <Circle cx={bodyLeftX + 14} cy={bodyBottomY - 8} r={2.2} fill={hazard} />
        </>
      ) : shape.style === "pickup" ? (
        <>
          {/* Bed */}
          <Rect x={bodyLeftX + 116} y={bodyTopY - 4} width={bodyLeftX + shape.length - 116 - 12} height={shape.bodyH + 4} rx={3} {...bodyCommon} />
          <Rect x={bodyLeftX + 122} y={bodyTopY + 2} width={bodyLeftX + shape.length - 122 - 18} height={shape.bodyH - 6} rx={2} fill="#060E18" />
          {/* Cab */}
          <Path
            d={`M ${bodyLeftX + 36} ${bodyBottomY} L ${bodyLeftX + 40} ${bodyTopY} L ${bodyLeftX + 58} ${bodyTopY} L ${bodyLeftX + 62} ${cabinTopY + 8} Q ${bodyLeftX + 66} ${cabinTopY} ${bodyLeftX + 72} ${cabinTopY} L ${bodyLeftX + 96} ${cabinTopY} Q ${bodyLeftX + 102} ${cabinTopY} ${bodyLeftX + 106} ${bodyTopY} L ${bodyLeftX + 110} ${bodyBottomY} Z`}
            {...bodyCommon}
          />
          {/* Cab window */}
          <Path
            d={`M ${bodyLeftX + 64} ${bodyTopY - 2} L ${bodyLeftX + 70} ${cabinTopY + 7} L ${bodyLeftX + 84} ${cabinTopY + 7} L ${bodyLeftX + 88} ${bodyTopY - 2} Z`}
            fill={glassFill}
            stroke="#0A2238"
            strokeWidth={0.75}
          />
          <Circle cx={bodyLeftX + 20} cy={bodyBottomY - 8} r={2.2} fill={accent} />
          <Circle cx={rear - 10} cy={bodyBottomY - 8} r={2.2} fill={hazard} />
        </>
      ) : shape.style === "box" || shape.style === "bus" ? (
        <>
          {/* Tall box body */}
          <Rect x={bodyLeftX + 8} y={bodyTopY} width={shape.length - 16} height={shape.bodyH} rx={shape.style === "bus" ? 5 : 4} {...bodyCommon} />
          {/* Window band */}
          <Rect x={bodyLeftX + 14} y={bodyTopY + 5} width={shape.length - 28} height={8} rx={2} fill={glassFill} opacity={0.85} />
          {shape.style === "bus"
            ? [0, 1, 2, 3, 4].map((i) => {
                const wx = bodyLeftX + 18 + i * ((shape.length - 40) / 5);
                return <Rect key={i} x={wx} y={bodyTopY + 16} width={16} height={10} rx={2} fill={glassFill} opacity={0.7} />;
              })
            : null}
          {/* Door line */}
          <Line x1={bodyLeftX + shape.length * 0.62} y1={bodyTopY} x2={bodyLeftX + shape.length * 0.62} y2={bodyBottomY} stroke={bodyStroke} strokeWidth={1} />
          <Circle cx={bodyLeftX + 18} cy={bodyBottomY - 8} r={2.2} fill={accent} />
          <Circle cx={rear - 10} cy={bodyBottomY - 8} r={2.2} fill={hazard} />
        </>
      ) : shape.style === "truck" || shape.style === "trailer" ? (
        <>
          {/* Cab */}
          <Path
            d={`M ${bodyLeftX + 34} ${bodyBottomY} L ${bodyLeftX + 38} ${bodyTopY} L ${bodyLeftX + 52} ${bodyTopY} L ${bodyLeftX + 56} ${cabinTopY + 8} Q ${bodyLeftX + 60} ${cabinTopY} ${bodyLeftX + 66} ${cabinTopY} L ${bodyLeftX + 86} ${cabinTopY} Q ${bodyLeftX + 92} ${cabinTopY} ${bodyLeftX + 95} ${bodyTopY} L ${bodyLeftX + 98} ${bodyBottomY} Z`}
            {...bodyCommon}
          />
          {/* Cab window */}
          <Path
            d={`M ${bodyLeftX + 58} ${bodyTopY - 2} L ${bodyLeftX + 64} ${cabinTopY + 7} L ${bodyLeftX + 76} ${cabinTopY + 7} L ${bodyLeftX + 80} ${bodyTopY - 2} Z`}
            fill={glassFill}
            stroke="#0A2238"
            strokeWidth={0.75}
          />
          {shape.style === "truck" ? (
            /* Flatbed */
            <Rect x={bodyLeftX + 108} y={bodyTopY - 2} width={bodyLeftX + shape.length - 108 - 12} height={10} rx={2} {...bodyCommon} />
          ) : (
            /* Trailer box */
            <Rect x={bodyLeftX + 106} y={cabinTopY + 6} width={bodyLeftX + shape.length - 106 - 10} height={shape.bodyH + 12} rx={3} {...bodyCommon} />
          )}
          {/* Cab lights */}
          <Circle cx={bodyLeftX + 40} cy={bodyBottomY - 8} r={2.2} fill={accent} />
          <Circle cx={rear - 8} cy={bodyBottomY - 8} r={2.2} fill={hazard} />
        </>
      ) : null}
    </G>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
  },
});
