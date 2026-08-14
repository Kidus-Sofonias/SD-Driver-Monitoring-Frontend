import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Grid } from "@react-three/drei";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import sedanUrl from "../../assets/models/kenney/sedan.glb";
import suvUrl from "../../assets/models/kenney/suv.glb";
import pickupUrl from "../../assets/models/kenney/truck-flat.glb";
import vanUrl from "../../assets/models/kenney/van.glb";
import busUrl from "../../assets/models/kenney/bus.glb";
import truckUrl from "../../assets/models/kenney/truck.glb";
import { useThemeColors } from "../theme/useTheme";

/**
 * Vehicle3DView (web) — a real 3D vehicle rendered per vehicle class.
 *
 * Models: Kenney "Car Kit" 3.1 (CC0, www.kenney.nl) — sedan, SUV, pickup
 * (flatbed truck), van, truck GLBs (each with separate wheel meshes), plus a
 * city bus GLB (CC-BY 3.0, Poly by Google via poly.pizza). Wheels spin with
 * speed and front wheels steer (yaw) with cornering while the body pitches
 * (braking), rolls (cornering) and bounces (bumps) on a critically-damped
 * spring tuned per class — heavier classes pitch/roll softer and are scaled
 * larger.
 *
 * Only used on web (see Vehicle3DView.native.tsx for the native fallback).
 */

export type VehicleCategory = string | null | undefined;

// Per-class model + spring tuning. Heavier vehicles get slower, softer
// suspension and a larger scale so the same signal reads differently.
const VEHICLE_DEFS: Record<
  string,
  {
    model: string;
    rate: number;
    pitchGain: number;
    rollGain: number;
    bounceGain: number;
    maxPitch: number;
    maxRoll: number;
    maxBounce: number;
    steerGain: number;
    maxSteer: number;
    scale: number;
  }
> = {
  sedan: { model: sedanUrl, rate: 7.0, pitchGain: 3.6, rollGain: 3.2, bounceGain: 9.0, maxPitch: 10, maxRoll: 9, maxBounce: 7, steerGain: 0.075, maxSteer: 0.55, scale: 1.0 },
  other: { model: sedanUrl, rate: 7.0, pitchGain: 3.6, rollGain: 3.2, bounceGain: 9.0, maxPitch: 10, maxRoll: 9, maxBounce: 7, steerGain: 0.075, maxSteer: 0.55, scale: 1.0 },
  suv: { model: suvUrl, rate: 5.6, pitchGain: 3.0, rollGain: 2.7, bounceGain: 7.5, maxPitch: 9, maxRoll: 8, maxBounce: 6, steerGain: 0.065, maxSteer: 0.5, scale: 1.12 },
  pickup: { model: pickupUrl, rate: 5.2, pitchGain: 2.9, rollGain: 2.6, bounceGain: 7.0, maxPitch: 9, maxRoll: 8, maxBounce: 6, steerGain: 0.06, maxSteer: 0.48, scale: 1.18 },
  van: { model: vanUrl, rate: 4.6, pitchGain: 2.6, rollGain: 2.4, bounceGain: 6.0, maxPitch: 8, maxRoll: 7, maxBounce: 5, steerGain: 0.055, maxSteer: 0.45, scale: 1.22 },
  bus: { model: busUrl, rate: 3.2, pitchGain: 2.0, rollGain: 1.9, bounceGain: 4.5, maxPitch: 6, maxRoll: 6, maxBounce: 4, steerGain: 0.045, maxSteer: 0.4, scale: 1.38 },
  heavy_truck: { model: truckUrl, rate: 2.8, pitchGain: 1.8, rollGain: 1.7, bounceGain: 4.0, maxPitch: 6, maxRoll: 5, maxBounce: 4, steerGain: 0.04, maxSteer: 0.38, scale: 1.3 },
  tractor_trailer: { model: truckUrl, rate: 2.4, pitchGain: 1.6, rollGain: 1.5, bounceGain: 3.6, maxPitch: 5, maxRoll: 5, maxBounce: 3.5, steerGain: 0.035, maxSteer: 0.35, scale: 1.5 },
};

const FALLBACK_DEF = VEHICLE_DEFS.sedan;

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(high, value));
}

function spring(current: number, target: number, rate: number, dt: number) {
  // Critically-damped convergence: value approaches target exponentially.
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

type Props = {
  category?: VehicleCategory;
  speedMps?: number | null;
  longitudinalAccel?: number | null;
  lateralAccel?: number | null;
  verticalAccel?: number | null;
  criticalStamp?: number;
  width?: number;
  showHud?: boolean;
  paused?: boolean;
};

type SpringState = {
  pitch: number;
  roll: number;
  bounce: number;
  steer: number;
  flash: number;
  lastCritical: number;
  dashOffset: number;
};

function CarModel({
  category,
  speedMps,
  longitudinalAccel,
  lateralAccel,
  verticalAccel,
  criticalStamp,
  showHud,
  paused,
}: Props) {
  const def = VEHICLE_DEFS[category ?? ""] ?? FALLBACK_DEF;
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const model = useRef<THREE.Group>(null);
  const dashRef = useRef<THREE.Group>(null);
  const flashLightRef = useRef<THREE.PointLight>(null);
  const flashRingRef = useRef<THREE.Mesh>(null);
  const wheels = useRef<THREE.Object3D[]>([]);
  const wheelAxes = useRef<THREE.Vector3[]>([]);
  const frontWheels = useRef<Set<THREE.Object3D>>(new Set());
  const spinAngles = useRef<number[]>([]);

  // Load the class-specific GLB imperatively (no Suspense) so loading state
  // and errors are explicit and the rest of the scene renders immediately.
  useEffect(() => {
    let disposed = false;
    setScene(null);
    setLoadError(null);
    const loader = new GLTFLoader();
    loader.load(
      def.model,
      (gltf) => {
        if (!disposed) setScene(gltf.scene);
      },
      undefined,
      (err) => {
        if (!disposed) setLoadError(String(err).slice(0, 200));
      }
    );
    return () => {
      disposed = true;
    };
  }, [def.model]);

  // Collect wheel meshes and their axle axes (the local axis of smallest
  // extent) so wheels spin in the right plane regardless of model layout.
  // Front wheels (name contains "front") also steer — they yaw around the
  // vertical axis with cornering instead of spinning straight ahead.
  useEffect(() => {
    if (!scene) {
      return;
    }
    const found: THREE.Object3D[] = [];
    const axes: THREE.Vector3[] = [];
    const fronts = new Set<THREE.Object3D>();
    scene.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && /wheel/i.test(o.name)) {
        found.push(o);
        if (/front/i.test(o.name)) {
          fronts.add(o);
        }
        const box = new THREE.Box3().setFromObject(o);
        const size = new THREE.Vector3();
        box.getSize(size);
        // Axle = thinnest local extent of the wheel geometry.
        const axis =
          size.x <= size.y && size.x <= size.z
            ? new THREE.Vector3(1, 0, 0)
            : size.z <= size.y
              ? new THREE.Vector3(0, 0, 1)
              : new THREE.Vector3(0, 1, 0);
        axes.push(axis);
      }
    });
    wheels.current = found;
    wheelAxes.current = axes;
    frontWheels.current = fronts;
    spinAngles.current = found.map(() => 0);
  }, [scene]);

  // Center the loaded model on its bounding box and seat it on the ground
  // (min y = 0), with the pitch pivot near the rear axle for nose-dive.
  const layout = useMemo(() => {
    if (!scene) {
      return null;
    }
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    // Normalize whatever source scale the model was authored at so it fills
    // the frame: target overall length ~2.6 units at scale 1.0.
    const baseScale = 2.6 / size.x;
    return {
      baseScale,
      offsetX: -(center.x + size.x * 0.28), // push pivot back toward the rear axle
      offsetY: -box.min.y,
      offsetZ: -center.z,
    };
  }, [scene]);

  const sim = useRef<SpringState>({
    pitch: 0,
    roll: 0,
    bounce: 0,
    steer: 0,
    flash: 0,
    lastCritical: criticalStamp ?? 0,
    dashOffset: 0,
  });

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const s = sim.current;
    if (!paused) {
      const speed = speedMps ?? 0;
      const pitchTarget = clamp(-(longitudinalAccel ?? 0) * def.pitchGain, -def.maxPitch, def.maxPitch);
      const rollTarget = clamp((lateralAccel ?? 0) * def.rollGain, -def.maxRoll, def.maxRoll);
      const bounceTarget = clamp((verticalAccel ?? 0) * def.bounceGain, -def.maxBounce, def.maxBounce);
      const steerTarget = clamp((lateralAccel ?? 0) * def.steerGain, -def.maxSteer, def.maxSteer);
      s.pitch = spring(s.pitch, pitchTarget, def.rate, dt);
      s.roll = spring(s.roll, rollTarget, def.rate * 0.85, dt);
      s.bounce = spring(s.bounce, bounceTarget, def.rate * 1.6, dt);
      s.steer = spring(s.steer, steerTarget, def.rate * 1.2, dt);
      s.dashOffset = (s.dashOffset + speed * dt) % 1;

      if ((criticalStamp ?? 0) !== s.lastCritical) {
        s.lastCritical = criticalStamp ?? 0;
        s.flash = 1;
      }
      s.flash = Math.max(0, s.flash - dt * 1.6);
    }

    if (model.current && layout) {
      const scale = layout.baseScale * def.scale;
      model.current.scale.setScalar(scale);
      model.current.position.set(layout.offsetX * scale, layout.offsetY * scale + s.bounce * 0.06, layout.offsetZ * scale);
      model.current.rotation.x = THREE.MathUtils.degToRad(s.pitch);
      model.current.rotation.z = THREE.MathUtils.degToRad(s.roll);
    }

    // Wheels spin with speed around their axle axis. Front wheels also steer:
    // each frame the wheel quaternion is rebuilt as steerQ * spinQ so the yaw
    // holds at a fixed angle while the axle rotation accumulates — steering
    // and rolling stack correctly without drifting.
    if (!paused) {
      const spin = (speedMps ?? 0) * 3.2 * dt;
      const steerYaw = s.steer;
      const up = new THREE.Vector3(0, 1, 0);
      const steerQ =
        steerYaw !== 0 ? new THREE.Quaternion().setFromAxisAngle(up, steerYaw) : null;
      for (let i = 0; i < wheels.current.length; i++) {
        const w = wheels.current[i];
        const axis = wheelAxes.current[i];
        if (w && axis) {
          spinAngles.current[i] = (spinAngles.current[i] ?? 0) + spin;
          const spinQ = new THREE.Quaternion().setFromAxisAngle(axis, spinAngles.current[i]);
          if (frontWheels.current.has(w) && steerQ) {
            w.quaternion.copy(steerQ).multiply(spinQ);
          } else {
            w.quaternion.copy(spinQ);
          }
        }
      }
    }

    if (dashRef.current) {
      dashRef.current.position.x = s.dashOffset * -3.2;
      dashRef.current.visible = (speedMps ?? 0) > 2;
    }
    if (flashLightRef.current) {
      flashLightRef.current.intensity = s.flash * 30;
    }
    if (flashRingRef.current) {
      const scale = 1 + (1 - s.flash) * 0.35;
      flashRingRef.current.scale.setScalar(s.flash > 0.02 ? scale : 0.001);
    }
  });

  return (
    <group>
      {scene ? (
        <group ref={model} rotation={[0, Math.PI, 0]}>
          <primitive object={scene} />
        </group>
      ) : null}
      {loadError ? (
        <mesh position={[0, 0.6, 0]}>
          <sphereGeometry args={[0.25, 16, 16]} />
          <meshStandardMaterial color="#F87171" />
        </mesh>
      ) : null}

      {showHud ? (
        <>
          {/* Scrolling road dashes — speed feels real, not just numbers */}
          <group ref={dashRef} position={[0, 0.01, -1.6]}>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <mesh key={i} position={[i * 0.55, 0, 0]}>
                <boxGeometry args={[0.28, 0.015, 3.4]} />
                <meshBasicMaterial color="#2A3E57" transparent opacity={0.55} />
              </mesh>
            ))}
          </group>

          {/* Radar-ish ground ring */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
            <ringGeometry args={[1.55, 1.62, 64]} />
            <meshBasicMaterial color="#7DD3FC" transparent opacity={0.14} side={THREE.DoubleSide} />
          </mesh>

          {/* Critical-event flash ring + red light */}
          <mesh ref={flashRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <ringGeometry args={[1.7, 1.82, 64]} />
            <meshBasicMaterial color="#F87171" transparent opacity={0.9} side={THREE.DoubleSide} />
          </mesh>
          <pointLight ref={flashLightRef} position={[0, 1.4, 0]} color="#F87171" distance={6} intensity={0} />
        </>
      ) : null}
    </group>
  );
}

function CameraRig() {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(4.4, 2.7, 5.1);
    camera.lookAt(0, 0.5, 0);
    camera.updateProjectionMatrix();
  }, [camera]);
  return null;
}

function Scene(props: Props) {
  const colors = useThemeColors();
  return (
    <>
      <CameraRig />
      <ambientLight intensity={0.65} />
      <directionalLight position={[5, 8, 4]} intensity={1.6} castShadow />
      <directionalLight position={[-5, 4, -3]} intensity={0.35} color="#BBD8FF" />
      <spotLight position={[0, 6, 0]} angle={0.7} penumbra={1} intensity={0.6} color="#7DD3FC" />

      <CarModel {...props} />

      {props.showHud ? (
        <>
          <ContactShadows position={[0, 0.001, 0]} opacity={0.5} scale={5.5} blur={2.4} far={2} resolution={256} color="#000000" />
          <Grid
            position={[0, 0, 0]}
            args={[12, 12]}
            cellSize={0.5}
            cellThickness={0.6}
            cellColor={colors.line}
            sectionSize={2.5}
            sectionThickness={1}
            sectionColor={colors.accentStrong}
            fadeDistance={18}
            fadeStrength={1.4}
            infiniteGrid
          />
        </>
      ) : null}
    </>
  );
}

export function Vehicle3DView(props: Props) {
  const width = props.width ?? 320;
  const height = Math.round(width * 0.62);
  return (
    <View style={[styles.wrap, { width, height }]} pointerEvents="none">
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        camera={{ fov: 34, position: [4.4, 2.7, 5.1], near: 0.1, far: 60 }}
        style={{ width, height }}
      >
        <Scene {...props} />
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
    borderRadius: 10,
  },
});
