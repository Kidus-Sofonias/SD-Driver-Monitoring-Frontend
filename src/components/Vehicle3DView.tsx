import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Grid } from "@react-three/drei";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import toycarUrl from "../../assets/models/toycar.glb";
import { useThemeColors } from "../theme/useTheme";

/**
 * Vehicle3DView (web) — a real 3D vehicle rendered from a downloaded GLTF car
 * model (Khronos glTF-Sample-Models "ToyCar", CC0), driven by live sensor
 * telemetry with the same physics model as the native SVG fallback:
 *   - pitch  ← longitudinal acceleration  (braking dives the nose, launch squats)
 *   - roll   ← signed lateral acceleration
 *   - bounce ← vertical acceleration minus gravity (bumps / rough road)
 * The BODY spring is critically damped; heavier classes get softer springs and
 * a larger model scale so the same signal reads differently per vehicle class.
 *
 * Only used on web (see Vehicle3DView.native.tsx for the native fallback).
 */

export type VehicleCategory = string | null | undefined;

const SPRING_TUNING: Record<string, { rate: number; pitchGain: number; rollGain: number; bounceGain: number; maxPitch: number; maxRoll: number; maxBounce: number; scale: number }> = {
  sedan: { rate: 7.0, pitchGain: 3.6, rollGain: 3.2, bounceGain: 9.0, maxPitch: 10, maxRoll: 9, maxBounce: 7, scale: 1.0 },
  other: { rate: 7.0, pitchGain: 3.6, rollGain: 3.2, bounceGain: 9.0, maxPitch: 10, maxRoll: 9, maxBounce: 7, scale: 1.0 },
  suv: { rate: 5.6, pitchGain: 3.0, rollGain: 2.7, bounceGain: 7.5, maxPitch: 9, maxRoll: 8, maxBounce: 6, scale: 1.09 },
  pickup: { rate: 5.2, pitchGain: 2.9, rollGain: 2.6, bounceGain: 7.0, maxPitch: 9, maxRoll: 8, maxBounce: 6, scale: 1.12 },
  van: { rate: 4.6, pitchGain: 2.6, rollGain: 2.4, bounceGain: 6.0, maxPitch: 8, maxRoll: 7, maxBounce: 5, scale: 1.16 },
  bus: { rate: 3.2, pitchGain: 2.0, rollGain: 1.9, bounceGain: 4.5, maxPitch: 6, maxRoll: 6, maxBounce: 4, scale: 1.28 },
  heavy_truck: { rate: 2.8, pitchGain: 1.8, rollGain: 1.7, bounceGain: 4.0, maxPitch: 6, maxRoll: 5, maxBounce: 4, scale: 1.34 },
  tractor_trailer: { rate: 2.4, pitchGain: 1.6, rollGain: 1.5, bounceGain: 3.6, maxPitch: 5, maxRoll: 5, maxBounce: 3.5, scale: 1.46 },
};

const TUNING_FALLBACK = SPRING_TUNING.sedan;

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
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const model = useRef<THREE.Group>(null);
  const dashRef = useRef<THREE.Group>(null);
  const flashLightRef = useRef<THREE.PointLight>(null);
  const flashRingRef = useRef<THREE.Mesh>(null);
  const tuning = SPRING_TUNING[category ?? ""] ?? TUNING_FALLBACK;

  // Load the GLTF car model imperatively (no Suspense) so loading progress
  // and errors are explicit and the rest of the scene renders immediately.
  useEffect(() => {
    let disposed = false;
    const loader = new GLTFLoader();
    loader.load(
      toycarUrl,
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
  }, []);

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
    const layout = {
      size,
      baseScale,
      offsetX: -(center.x + size.x * 0.28), // push pivot back toward the rear axle
      offsetY: -box.min.y,
      offsetZ: -center.z,
    };
    return layout;
  }, [scene]);

  const sim = useRef<SpringState>({
    pitch: 0,
    roll: 0,
    bounce: 0,
    flash: 0,
    lastCritical: criticalStamp ?? 0,
    dashOffset: 0,
  });

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const s = sim.current;
    if (!paused) {
      const speed = speedMps ?? 0;
      const pitchTarget = clamp(-(longitudinalAccel ?? 0) * tuning.pitchGain, -tuning.maxPitch, tuning.maxPitch);
      const rollTarget = clamp((lateralAccel ?? 0) * tuning.rollGain, -tuning.maxRoll, tuning.maxRoll);
      const bounceTarget = clamp((verticalAccel ?? 0) * tuning.bounceGain, -tuning.maxBounce, tuning.maxBounce);
      s.pitch = spring(s.pitch, pitchTarget, tuning.rate, dt);
      s.roll = spring(s.roll, rollTarget, tuning.rate * 0.85, dt);
      s.bounce = spring(s.bounce, bounceTarget, tuning.rate * 1.6, dt);
      s.dashOffset = (s.dashOffset + speed * dt) % 1;

      if ((criticalStamp ?? 0) !== s.lastCritical) {
        s.lastCritical = criticalStamp ?? 0;
        s.flash = 1;
      }
      s.flash = Math.max(0, s.flash - dt * 1.6);
    }

    if (model.current && layout) {
      const scale = layout.baseScale * tuning.scale;
      model.current.scale.setScalar(scale);
      model.current.position.set(layout.offsetX * scale, layout.offsetY * scale + s.bounce * 0.06, layout.offsetZ * scale);
      model.current.rotation.x = THREE.MathUtils.degToRad(s.pitch);
      model.current.rotation.z = THREE.MathUtils.degToRad(s.roll);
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
        <group
          ref={model}
          rotation={[0, Math.PI, 0]} // face the camera's 3/4 view
        >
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


