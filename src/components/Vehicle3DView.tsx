import React, { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Grid, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import sedanUrl from "../../assets/models/kenney/sedan.glb";
import suvUrl from "../../assets/models/kenney/suv.glb";
import pickupUrl from "../../assets/models/kenney/truck-flat.glb";
import vanUrl from "../../assets/models/kenney/van.glb";
import busUrl from "../../assets/models/kenney/bus.glb";
import truckUrl from "../../assets/models/kenney/truck.glb";
// Phase 3c: user-provided Sketchfab models (see assets/models/CREDITS.md).
// All four are authored with the FRONT at +z (verified by wheel positions and
// roof profile), matching the Kenney convention, so no orientation flip.
import tataSignaUrl from "../../assets/models/sketchfab/tata_signa.glb";
import roadHdUrl from "../../assets/models/sketchfab/road_hd.glb";
// Phase 9: realistic per-class models (see assets/models/CREDITS.md). These
// replace the stylized defaults: Generic Sedan (Z-axis, front +z), Pajero 4WD
// (Z-axis), Hilux pickup + Van (X-axis, rotated via preRotateY), Busscar
// Micruss bus (Z-axis, front +z, with separate rim+tire wheel meshes).
import realisticSedanUrl from "../../assets/models/sketchfab/realistic/generic_sedan.glb";
import realisticSuvUrl from "../../assets/models/sketchfab/realistic/pajero_4wd.glb";
import realisticPickupUrl from "../../assets/models/sketchfab/realistic/hilux_pickup.glb";
import realisticVanUrl from "../../assets/models/sketchfab/realistic/van.glb";
import realisticBusUrl from "../../assets/models/sketchfab/realistic/busscar_micruss.glb";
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
 * Camera is a behind-the-vehicle "drone" chase view: the car drifts left and
 * right within its lane under lateral acceleration and settles back to the
 * centre, the road (asphalt + scrolling centre dashes) streams underneath at
 * road speed, and the rear brake lights glow red whenever the system detects
 * braking (negative longitudinal acceleration).
 *
 * Only used on web (see Vehicle3DView.native.tsx for the native fallback).
 */

export type VehicleCategory = string | null | undefined;

// Per-class model + spring tuning. Heavier vehicles get slower, softer
// suspension and a larger scale so the same signal reads differently.
// `wheelSpin` disables per-wheel rotation for models whose wheels are merged
// into the body mesh (Sketchfab BYD tires + the city buses) — body physics
// still apply; individual wheel spin only shows where separate wheel meshes
// exist (Kenney pack, Land Cruiser, Tata Signa).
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
    laneGain: number;
    laneRate: number;
    maxLane: number;
    yawGain: number;
    maxYaw: number;
    steerGain: number;
    maxSteer: number;
    scale: number;
    wheelSpin: boolean;
    /** Pre-rotation (rad) applied to the loaded scene so the model's length
        axis aligns with z and the front ends up at +z (author layouts vary). */
    preRotateY?: number;
  }
> = {
  sedan: { model: realisticSedanUrl, rate: 7.0, pitchGain: 3.6, rollGain: 3.2, bounceGain: 9.0, maxPitch: 10, maxRoll: 9, maxBounce: 7, laneGain: 0.30, laneRate: 2.2, maxLane: 1.5, yawGain: 0.055, maxYaw: 0.30, steerGain: 1.2, maxSteer: 0.55, scale: 1.0, wheelSpin: true },
  other: { model: realisticSedanUrl, rate: 7.0, pitchGain: 3.6, rollGain: 3.2, bounceGain: 9.0, maxPitch: 10, maxRoll: 9, maxBounce: 7, laneGain: 0.30, laneRate: 2.2, maxLane: 1.5, yawGain: 0.055, maxYaw: 0.30, steerGain: 1.2, maxSteer: 0.55, scale: 1.0, wheelSpin: true },
  suv: { model: realisticSuvUrl, rate: 5.6, pitchGain: 3.0, rollGain: 2.7, bounceGain: 7.5, maxPitch: 9, maxRoll: 8, maxBounce: 6, laneGain: 0.28, laneRate: 2.1, maxLane: 1.5, yawGain: 0.050, maxYaw: 0.28, steerGain: 1.15, maxSteer: 0.50, scale: 1.12, wheelSpin: true },
  pickup: { model: realisticPickupUrl, rate: 5.2, pitchGain: 2.9, rollGain: 2.6, bounceGain: 7.0, maxPitch: 9, maxRoll: 8, maxBounce: 6, laneGain: 0.26, laneRate: 2.0, maxLane: 1.5, yawGain: 0.048, maxYaw: 0.27, steerGain: 1.1, maxSteer: 0.48, scale: 1.18, wheelSpin: true, preRotateY: Math.PI / 2 },
  van: { model: realisticVanUrl, rate: 4.6, pitchGain: 2.6, rollGain: 2.4, bounceGain: 6.0, maxPitch: 8, maxRoll: 7, maxBounce: 5, laneGain: 0.24, laneRate: 1.9, maxLane: 1.5, yawGain: 0.045, maxYaw: 0.25, steerGain: 1.05, maxSteer: 0.45, scale: 1.22, wheelSpin: true, preRotateY: Math.PI / 2 },
  // Busscar Micruss bus: authored length along Z (front at +z, verified by the
  // front wheel positions at cz +8.6 vs rear at cz -5.4) with separate
  // rim+tire wheel meshes so per-wheel spin works. No pre-rotation needed.
  bus: { model: realisticBusUrl, rate: 3.2, pitchGain: 2.0, rollGain: 1.9, bounceGain: 4.5, maxPitch: 6, maxRoll: 6, maxBounce: 4, laneGain: 0.20, laneRate: 1.7, maxLane: 1.4, yawGain: 0.038, maxYaw: 0.22, steerGain: 1.0, maxSteer: 0.40, scale: 1.38, wheelSpin: true },
  heavy_truck: { model: tataSignaUrl, rate: 2.8, pitchGain: 1.8, rollGain: 1.7, bounceGain: 4.0, maxPitch: 6, maxRoll: 5, maxBounce: 4, laneGain: 0.19, laneRate: 1.6, maxLane: 1.4, yawGain: 0.035, maxYaw: 0.20, steerGain: 0.95, maxSteer: 0.38, scale: 1.3, wheelSpin: true },
  tractor_trailer: { model: truckUrl, rate: 2.4, pitchGain: 1.6, rollGain: 1.5, bounceGain: 3.6, maxPitch: 5, maxRoll: 5, maxBounce: 3.5, laneGain: 0.17, laneRate: 1.5, maxLane: 1.3, yawGain: 0.032, maxYaw: 0.18, steerGain: 0.9, maxSteer: 0.35, scale: 1.5, wheelSpin: true },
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
  height?: number;
  showHud?: boolean;
  paused?: boolean;
  interactive?: boolean;
};

type SpringState = {
  pitch: number;
  roll: number;
  bounce: number;
  steer: number;
  lane: number;
  laneVel: number;
  yaw: number;
  brakeGlow: number;
  braking: boolean;
  flash: number;
  lastCritical: number;
  dashOffset: number;
  filteredLong: number;
  filteredLat: number;
  filteredVertical: number;
};

// Scrolling road surface. Tries the user-provided road_hd.glb first (tiled
// end-to-end and streamed toward the camera at road speed); until it loads
// (or if it fails) falls back to the procedural asphalt + centre dashes.
const ROAD_TILE = 22;
const ROAD_WIDTH = 8;

function GlbRoad({ speedMps, paused }: { speedMps?: number | null; paused?: boolean }) {
  const [roadScene, setRoadScene] = useState<THREE.Group | null>(null);
  const [roadFailed, setRoadFailed] = useState(false);
  const roadScale = useRef<THREE.Vector3>(new THREE.Vector3(1, 1, 1));
  const copies = useRef<(THREE.Group | null)[]>([]);
  const offset = useRef(0);

  useEffect(() => {
    let disposed = false;
    const loader = new GLTFLoader();
    loader.load(
      roadHdUrl,
      (gltf) => {
        if (disposed) return;
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const sz = new THREE.Vector3();
        box.getSize(sz);
        // Scale non-uniformly: stretch the authored road so it is ROAD_WIDTH
        // wide (x) and ROAD_TILE long (z) regardless of the source aspect.
        const sx = ROAD_WIDTH / Math.max(0.001, sz.x);
        const szz = ROAD_TILE / Math.max(0.001, sz.z);
        roadScale.current.set(sx, 1, szz);
        setRoadScene(gltf.scene);
      },
      undefined,
      () => {
        if (!disposed) setRoadFailed(true);
      }
    );
    return () => {
      disposed = true;
    };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    if (!paused) {
      offset.current = (offset.current + (speedMps ?? 0) * dt) % ROAD_TILE;
    }
    copies.current.forEach((c, i) => {
      if (c) {
        c.position.z = -ROAD_TILE * 1.5 + offset.current + i * ROAD_TILE;
      }
    });
  });

  if (roadScene && !roadFailed) {
    return (
      <group>
        {[0, 1, 2, 3].map((i) => (
          <primitive
            key={i}
            object={roadScene.clone()}
            scale={roadScale.current}
            ref={(o: THREE.Group | null) => {
              copies.current[i] = o;
            }}
          />
        ))}
      </group>
    );
  }

  // Fallback: dark perception-style wireframe road with bright cyan lane lines.
  return (
    <group>
      {/* Dark ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, 0]}>
        <planeGeometry args={[40, 46]} />
        <meshStandardMaterial color="#060A10" roughness={0.95} metalness={0.0} />
      </mesh>
      {/* Road surface — dark with slight transparency */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]}>
        <planeGeometry args={[10, 46]} />
        <meshBasicMaterial color="#080E18" transparent opacity={0.8} />
      </mesh>
      {/* Bright cyan lane edges — thick glowing lines like the image */}
      {[-4.0, -3.2, 3.2, 4.0].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.001, 0]}>
          <planeGeometry args={[0.18, 46]} />
          <meshBasicMaterial color="#00D4FF" transparent opacity={0.8} />
        </mesh>
      ))}
      {/* Inner lane divider lines — thinner, dimmer */}
      {[-1.6, 1.6].map((x) => (
        <mesh key={`inner-${x}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.001, 0]}>
          <planeGeometry args={[0.08, 46]} />
          <meshBasicMaterial color="#00AACC" transparent opacity={0.4} />
        </mesh>
      ))}
      {/* Scrolling centre dashes — bright cyan */}
      {Array.from({ length: 20 }).map((_, i) => (
        <mesh key={i} position={[0, 0.003, -22.4 + i * 2.4]}>
          <planeGeometry args={[0.16, 1.3]} />
          <meshBasicMaterial color="#00D4FF" transparent opacity={0.6} />
        </mesh>
      ))}
    </group>
  );
}

// Deterministic pseudo-random from a seed (stable per building).
function seededRand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// LiDAR/Radar wireframe cityscape — translucent wireframe boxes scrolling
// alongside the road. Gives a modern autonomous-vehicle perception vibe
// instead of solid blocky buildings.
const WIREFRAME_COLORS = ["#00AACC", "#0088AA", "#0099BB", "#00BBDD", "#007799"];

function Cityscape({ speedMps, paused }: { speedMps?: number | null; paused?: boolean }) {
  const offset = useRef(0);
  const tiles = useRef<(THREE.Group | null)[]>([]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    if (!paused) {
      offset.current = (offset.current + (speedMps ?? 0) * dt) % ROAD_TILE;
    }
    tiles.current.forEach((t, i) => {
      if (t) {
        t.position.z = -ROAD_TILE * 1.6 + offset.current + i * ROAD_TILE;
      }
    });
  });

  return (
    <group>
      {[0, 1, 2, 3, 4, 5].map((tile) => (
        <group
          key={tile}
          ref={(o: THREE.Group | null) => {
            tiles.current[tile] = o;
          }}
        >
          {[-1, 1].map((side) => {
            const count = 2 + Math.floor(seededRand(tile * 13 + side * 7) * 3);
            const boxes: React.ReactNode[] = [];
            for (let b = 0; b < count; b++) {
              const r1 = seededRand(tile * 31 + side * 17 + b * 11);
              const r2 = seededRand(tile * 47 + side * 23 + b * 19);
              const h = 2.0 + r1 * 5.0;
              const w = 2.0 + r2 * 2.2;
              const x = side * (5.2 + r2 * 1.9);
              const z = -ROAD_TILE / 2 + (b + 0.5) * (ROAD_TILE / count);
              const color = WIREFRAME_COLORS[Math.floor(seededRand(tile * 61 + b * 29) * WIREFRAME_COLORS.length)];
              boxes.push(
                <group key={`${side}-${b}`} position={[x, h / 2, z]}>
                  {/* Wireframe box — edges only, translucent fill */}
                  <mesh>
                    <boxGeometry args={[w, h, 2.6]} />
                    <meshBasicMaterial
                      color={color}
                      wireframe
                      transparent
                      opacity={0.25}
                    />
                  </mesh>
                  {/* Solid outline edges for crisp wireframe look */}
                  <lineSegments>
                    <edgesGeometry args={[new THREE.BoxGeometry(w, h, 2.6)]} />
                    <lineBasicMaterial color={color} transparent opacity={0.8} />
                  </lineSegments>
                  {/* Scanning line effect — horizontal plane sweeping up the building */}
                  <mesh position={[0, -h / 2 + ((Date.now() * 0.001 + seededRand(tile * 100 + b * 50) * 10) % h), 0]}>
                    <planeGeometry args={[w * 1.02, 0.06]} />
                    <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} />
                  </mesh>
                  {/* Ground footprint glow */}
                  <mesh position={[0, -h / 2 + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[w + 0.3, 2.9]} />
                    <meshBasicMaterial color={color} transparent opacity={0.05} />
                  </mesh>
                </group>
              );
            }
            return <group key={side}>{boxes}</group>;
          })}
        </group>
      ))}
    </group>
  );
}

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
  const flashLightRef = useRef<THREE.PointLight>(null);
  const flashRingRef = useRef<THREE.Mesh>(null);
  const brakeMatL = useRef<THREE.MeshStandardMaterial>(null);
  const brakeMatR = useRef<THREE.MeshStandardMaterial>(null);
  const brakeGlowLight = useRef<THREE.PointLight>(null);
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
        if (disposed) return;
        // Author layouts vary: rotate the whole scene so the length axis runs
        // along z and the front points to +z before the layout normalizes it.
        if (def.preRotateY) {
          gltf.scene.rotation.y = def.preRotateY;
          gltf.scene.updateMatrixWorld(true);
        }
        setScene(gltf.scene);
      },
      undefined,
      (err) => {
        if (!disposed) setLoadError(String(err).slice(0, 200));
      }
    );
    return () => {
      disposed = true;
    };
  }, [def.model, def.preRotateY]);

  // Collect wheel meshes and their axle axes (the local axis of smallest
  // extent) so wheels spin in the right plane regardless of model layout.
  // Names vary per pack (wheel/tire/tyre + Sketchfab's "tyer" typo), and some
  // models (Land Cruiser) name wheels without "front", so front wheels are
  // ALSO classified geometrically: any wheel whose center sits ahead of the
  // model's z-center is a front wheel (front = +z for every model we ship).
  useEffect(() => {
    if (!scene) {
      return;
    }
    const modelBox = new THREE.Box3().setFromObject(scene);
    const modelMinY = modelBox.min.y;
    const modelHeight = Math.max(0.001, modelBox.max.y - modelBox.min.y);
    const modelMinX = modelBox.min.x;
    const modelMaxX = modelBox.max.x;
    const modelMinZ = modelBox.min.z;
    const modelMaxZ = modelBox.max.z;
    const modelHalfX = Math.max(0.001, (modelMaxX - modelMinX) / 2);
    const modelHalfZ = Math.max(0.001, (modelMaxZ - modelMinZ) / 2);
    const modelCenterZ = (modelBox.min.z + modelBox.max.z) / 2;
    const found: THREE.Object3D[] = [];
    const axes: THREE.Vector3[] = [];
    const fronts = new Set<THREE.Object3D>();
    const named: THREE.Object3D[] = [];
    const geo: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) {
        return;
      }
      const mesh = o as THREE.Mesh;
      o.updateWorldMatrix(true, false);
      const box = new THREE.Box3().setFromObject(o);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const w = new THREE.Vector3();
      o.getWorldPosition(w);
      const isNamedWheel = /wheel|tire|tyre|tyer/i.test(o.name);
      if (isNamedWheel) {
        named.push(o);
      } else {
        // Geometric fallback: a wheel is a small mesh that is roughly round in
        // the vertical plane (the two non-thinnest extents are within 50% and
        // > 0.05 units), its axle is horizontal (thinnest dim is x or z, not
        // y — that excludes flat horizontal plates), it sits in the lower
        // half of the vehicle, and it hugs one of the model's sides. The
        // thinnest extent becomes the spin axis (a wheel spins about its own
        // axle, which points sideways).
        const dims = [size.x, size.y, size.z];
        let thinnest = 0;
        if (dims[1] < dims[thinnest]) thinnest = 1;
        if (dims[2] < dims[thinnest]) thinnest = 2;
        const axleHorizontal = thinnest !== 1;
        const otherA = dims[(thinnest + 1) % 3];
        const otherB = dims[(thinnest + 2) % 3];
        const roundish =
          axleHorizontal &&
          Math.min(otherA, otherB) > 0.05 &&
          Math.min(otherA, otherB) / Math.max(otherA, otherB) > 0.5;
        const lowEnough = center.y - modelMinY < modelHeight * 0.5;
        const nearCorner =
          (Math.abs(center.x - modelMinX) < modelHalfX * 0.55 ||
            Math.abs(modelMaxX - center.x) < modelHalfX * 0.55) &&
          (Math.abs(center.z - modelMinZ) < modelHalfZ * 0.55 ||
            Math.abs(modelMaxZ - center.z) < modelHalfZ * 0.55);
        if (roundish && lowEnough && nearCorner) {
          geo.push(o);
        }
      }
    });
    // Prefer explicit names; fall back to geometric candidates only when the
    // model doesn't name its wheels (Sketchfab realistic packs use Object_N).
    const candidates = named.length > 0 ? named : geo;
    candidates.forEach((o) => {
      found.push(o);
      const w = new THREE.Vector3();
      o.getWorldPosition(w);
      if (/front/i.test(o.name) || w.z > modelCenterZ) {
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
    });
    wheels.current = found;
    wheelAxes.current = axes;
    frontWheels.current = fronts;
    spinAngles.current = found.map(() => 0);
  }, [scene]);

  // Center the loaded model on its bounding box and seat it on the ground
  // (min y = 0), with the pitch pivot near the rear axle for nose-dive.
  // Brake light positions are derived from the same box: the camera sits
  // behind the car, and the model group is rotated PI so the scene-local
  // -z end (min.z) faces the camera — that's where the tail lights live.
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
    // the frame. The long axis is x on the Kenney pack but z on the Sketchfab
    // cars/trucks — normalize by the MAX horizontal extent so either works.
    const baseScale = 2.6 / Math.max(size.x, size.z);
    // Pitch pivot sits near the rear axle along the model's LENGTH axis.
    const longAxisX = size.x >= size.z;
    const offsetX = longAxisX ? -(center.x + size.x * 0.28) : -center.x;
    const offsetZ = longAxisX ? -center.z : -(center.z + size.z * 0.28);
    return {
      baseScale,
      offsetX,
      offsetY: -box.min.y,
      offsetZ,
      brakeX: size.x * 0.32,
      brakeY: size.y * 0.5,
      brakeZ: box.min.z + size.z * 0.01,
      brakeW: size.x * 0.1,
      brakeH: size.y * 0.045,
      brakeD: size.z * 0.02,
    };
  }, [scene]);

  const sim = useRef<SpringState>({
    pitch: 0,
    roll: 0,
    bounce: 0,
    steer: 0,
    lane: 0,
    laneVel: 0,
    yaw: 0,
    brakeGlow: 0,
    braking: false,
    flash: 0,
    lastCritical: criticalStamp ?? 0,
    dashOffset: 0,
    filteredLong: 0,
    filteredLat: 0,
    filteredVertical: 0,
  });

  // Dev-only introspection so automated browser checks can assert on the real
  // physics state (lane drift, brake glow) instead of pixel-guessing.
  useEffect(() => {
    if (typeof __DEV__ !== "undefined" && __DEV__ && typeof window !== "undefined") {
      (window as unknown as { __dp3d?: () => unknown }).__dp3d = () => {
        let box = null;
        let rawBox = null;
        if (model.current) {
          const b = new THREE.Box3().setFromObject(model.current);
          const sz = new THREE.Vector3();
          const c = new THREE.Vector3();
          b.getSize(sz);
          b.getCenter(c);
          box = { size: sz.toArray().map((v) => +v.toFixed(3)), center: c.toArray().map((v) => +v.toFixed(3)) };
          const sceneNode = model.current.children.find((ch) => (ch as THREE.Group).isGroup || (ch as THREE.Mesh).isMesh) as THREE.Object3D | undefined;
          if (sceneNode) {
            const rb = new THREE.Box3().setFromObject(sceneNode);
            rawBox = { size: rb.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(3)) };
          }
        }
        return {
          lane: sim.current.lane,
          yaw: sim.current.yaw,
          steer: sim.current.steer,
          braking: sim.current.braking,
          brakeGlow: sim.current.brakeGlow,
          pitch: sim.current.pitch,
          roll: sim.current.roll,
          bounce: sim.current.bounce,
          wheels: wheels.current.length,
          box,
          rawBox,
          groupScale: model.current ? model.current.scale.x : null,
        };
      };
    }
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const s = sim.current;
    const speed = speedMps ?? 0;
    const rawLong = clamp(longitudinalAccel ?? 0, -10, 10);
    const rawLat = clamp(lateralAccel ?? 0, -8, 8);
    const rawVertical = clamp(verticalAccel ?? 0, -6, 6);
    s.filteredLong = spring(s.filteredLong, rawLong, 5.5, dt);
    s.filteredLat = spring(s.filteredLat, rawLat, 5.5, dt);
    s.filteredVertical = spring(s.filteredVertical, rawVertical, 4.5, dt);
    const longAccel = s.filteredLong;
    const latAccel = s.filteredLat;
    const pitchTarget = clamp(-longAccel * def.pitchGain, -def.maxPitch, def.maxPitch);
    const rollTarget = clamp(latAccel * def.rollGain, -def.maxRoll, def.maxRoll);
    const bounceTarget = clamp(s.filteredVertical * def.bounceGain, -def.maxBounce, def.maxBounce);
    s.pitch = spring(s.pitch, pitchTarget, def.rate, dt);
    s.roll = spring(s.roll, rollTarget, def.rate * 0.85, dt);
    s.bounce = spring(s.bounce, bounceTarget, def.rate * 1.6, dt);

      // Lane position: lateral acceleration pushes the car sideways in its
      // lane; when the corner ends it settles back to the centre. The yaw
      // and front-wheel steer follow the lane velocity so the nose points
      // where the car is actually going.
    const laneTarget = clamp(latAccel * def.laneGain, -def.maxLane, def.maxLane);
    const prevLane = s.lane;
    s.lane = spring(s.lane, laneTarget, def.laneRate, dt);
    s.laneVel = (s.lane - prevLane) / Math.max(dt, 1e-4);
    const yawTarget = clamp(latAccel * def.yawGain + s.laneVel * 0.1, -def.maxYaw, def.maxYaw);
    s.yaw = spring(s.yaw, yawTarget, def.rate * 0.9, dt);
    const steerTarget = clamp(s.yaw * def.steerGain, -def.maxSteer, def.maxSteer);
    s.steer = spring(s.steer, steerTarget, def.rate * 1.6, dt);

      // Brake lights: hysteresis so a single noisy sample doesn't flicker
      // them; glow ramps in fast and decays slowly.
    if (longAccel < -1.4) {
      s.braking = true;
    } else if (longAccel > -0.6) {
      s.braking = false;
    }
    const glowTarget = s.braking ? (longAccel < -5 ? 1.5 : 1) : 0;
    s.brakeGlow = spring(s.brakeGlow, glowTarget, s.braking ? 10 : 3.5, dt);

    s.dashOffset = (s.dashOffset + speed * dt) % 2.4;

    if ((criticalStamp ?? 0) !== s.lastCritical) {
      s.lastCritical = criticalStamp ?? 0;
      s.flash = 1;
    }
    s.flash = Math.max(0, s.flash - dt * 1.6);

    if (model.current && layout) {
      const scale = layout.baseScale * def.scale;
      model.current.scale.setScalar(scale);
      model.current.position.set(
        layout.offsetX * scale + s.lane,
        layout.offsetY * scale + s.bounce * 0.06,
        layout.offsetZ * scale
      );
      model.current.rotation.set(
        THREE.MathUtils.degToRad(s.pitch),
        Math.PI + s.yaw,
        THREE.MathUtils.degToRad(s.roll)
      );
    }

    // Wheels spin with speed around their axle axis. Front wheels also steer:
    // each frame the wheel quaternion is rebuilt as steerQ * spinQ so the yaw
    // holds at a fixed angle while the axle rotation accumulates — steering
    // and rolling stack correctly without drifting.
    if (!paused && def.wheelSpin) {
      const spin = speed * 3.2 * dt;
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

    if (brakeMatL.current) {
      brakeMatL.current.emissiveIntensity = s.brakeGlow * 2.6;
    }
    if (brakeMatR.current) {
      brakeMatR.current.emissiveIntensity = s.brakeGlow * 2.6;
    }
    if (brakeGlowLight.current) {
      brakeGlowLight.current.intensity = s.brakeGlow * 2.2;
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
      {scene && layout ? (
        <group ref={model} rotation={[0, Math.PI, 0]}>
          <primitive object={scene} />
          {/* Brake lights — glow red when braking is detected. Positioned at
              the scene-local -z end (box.min.z), which faces the camera. */}
          <mesh position={[-layout.brakeX, layout.brakeY, layout.brakeZ]}>
            <boxGeometry args={[layout.brakeW, layout.brakeH, layout.brakeD]} />
            <meshStandardMaterial
              ref={brakeMatL}
              color="#3A0D0D"
              emissive="#FF1F1F"
              emissiveIntensity={0}
            />
          </mesh>
          <mesh position={[layout.brakeX, layout.brakeY, layout.brakeZ]}>
            <boxGeometry args={[layout.brakeW, layout.brakeH, layout.brakeD]} />
            <meshStandardMaterial
              ref={brakeMatR}
              color="#3A0D0D"
              emissive="#FF1F1F"
              emissiveIntensity={0}
            />
          </mesh>
          <pointLight
            ref={brakeGlowLight}
            position={[0, layout.brakeY * 0.8, layout.brakeZ - layout.brakeD * 4]}
            color="#FF2020"
            distance={4.5}
            intensity={0}
          />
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
          {/* Road — user's road_hd.glb (tiled + scrolling) with procedural
              fallback until it loads. */}
          <GlbRoad speedMps={speedMps} paused={paused} />

          {/* Critical-event flash ring + red light */}
          <mesh ref={flashRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <ringGeometry args={[1.7, 1.82, 64]} />
            <meshBasicMaterial color="#FF4444" transparent opacity={0.9} side={THREE.DoubleSide} />
          </mesh>
          <pointLight ref={flashLightRef} position={[0, 1.4, 0]} color="#FF4444" distance={6} intensity={0} />
        </>
      ) : (
        /* Mini fleet cards: a soft ground shadow instead of the full road */
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
          <circleGeometry args={[1.7, 48]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.18} />
        </mesh>
      )}
    </group>
  );
}

// Behind-the-vehicle drone chase camera. It drifts a little with the car's
// lane position so the road still streams by and the steering reads clearly.
// Distant vehicle ahead — small, muted, semi-transparent detected vehicle.
function DistantVehicle() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!ref.current) return;
    // Subtle breathing scale
    const s = 1 + Math.sin(Date.now() * 0.001) * 0.005;
    ref.current.scale.setScalar(s);
  });
  return (
    <group ref={ref} position={[0.3, 0.25, -14]} scale={0.35}>
      {/* Simple box approximation of a car silhouette */}
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[1.6, 0.5, 3.2]} />
        <meshStandardMaterial color="#1A3050" transparent opacity={0.6} roughness={0.8} />
      </mesh>
      {/* Cabin */}
      <mesh position={[0, 0.65, -0.2]}>
        <boxGeometry args={[1.3, 0.35, 1.8]} />
        <meshStandardMaterial color="#0A2040" transparent opacity={0.5} roughness={0.9} />
      </mesh>
      {/* Tail lights — faint red */}
      <mesh position={[-0.6, 0.3, 1.6]}>
        <boxGeometry args={[0.2, 0.08, 0.05]} />
        <meshBasicMaterial color="#CC2222" transparent opacity={0.6} />
      </mesh>
      <mesh position={[0.6, 0.3, 1.6]}>
        <boxGeometry args={[0.2, 0.08, 0.05]} />
        <meshBasicMaterial color="#CC2222" transparent opacity={0.6} />
      </mesh>
      {/* Detection glow */}
      <pointLight position={[0, 0.3, 0]} intensity={0.3} color="#3388BB" distance={4} />
    </group>
  );
}

// Sensor particles — floating LiDAR/radar points scattered around the scene.
const PARTICLE_COUNT = 80;
const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
for (let i = 0; i < PARTICLE_COUNT; i++) {
  particlePositions[i * 3] = (Math.random() - 0.5) * 30;
  particlePositions[i * 3 + 1] = Math.random() * 6 + 0.5;
  particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 40 - 5;
}

function SensorParticles() {
  const ref = useRef<THREE.Points>(null);
  useFrame((_, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 0.02;
  });
  return (
    <points ref={ref} position={[0, 0, -5]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.06} color="#3399CC" transparent opacity={0.4} sizeAttenuation />
    </points>
  );
}

function CameraRig({ lateralAccel }: { lateralAccel?: number | null }) {
  const { camera } = useThree();
  const x = useRef(0);
  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const target = clamp((lateralAccel ?? 0) * 0.09, -0.55, 0.55);
    x.current = spring(x.current, target, 2.2, dt);
    // Camera: behind and above the vehicle, looking forward at road vanishing point
    camera.position.set(x.current, 3.8, 10.0);
    camera.lookAt(x.current * 0.7, 0.8, -8);
  });
  return null;
}

function Scene(props: Props) {
  const colors = useThemeColors();
  return (
    <>
      {props.interactive ? <OrbitControls enablePan enableZoom enableRotate target={[0, 0.7, 0]} /> : <CameraRig lateralAccel={props.lateralAccel} />}
      <CameraRig lateralAccel={props.lateralAccel} />
      {/* Dark perception background — autonomous vehicle HUD style */}
      <color attach="background" args={["#060A10"]} />
      <fog attach="fog" args={["#060A10", 18, 48]} />
      {/* Cool blue/cyan lighting */}
      <ambientLight intensity={0.5} />
      <hemisphereLight args={["#3388BB", "#0A1018", 0.5]} />
      <directionalLight position={[5, 12, 8]} intensity={2.2} castShadow color="#88CCEE" />
      <directionalLight position={[-6, 8, -4]} intensity={0.8} color="#4488AA" />
      <spotLight position={[0, 12, 5]} angle={0.7} penumbra={1} intensity={0.8} color="#5599BB" />
      {/* Blue fill from above for the vehicle body */}
      <pointLight position={[0, 4, 3]} intensity={0.5} color="#77BBDD" distance={14} />
      {/* Cyan rim light from below for undercarriage glow */}
      <pointLight position={[0, -0.5, 2]} intensity={0.2} color="#00D4FF" distance={8} />

      <CarModel {...props} />

      {props.showHud ? (
        <>
          <Cityscape speedMps={props.speedMps} paused={props.paused} />
          {/* Full perspective ground grid — extends far to both sides like the image */}
          <Grid
            position={[0, -0.005, 0]}
            args={[60, 60]}
            cellSize={2}
            cellThickness={0.3}
            cellColor="#0A3050"
            sectionSize={10}
            sectionThickness={0.6}
            sectionColor="#00BBDD"
            fadeDistance={50}
            fadeStrength={1.0}
            infiniteGrid
          />
          {/* Horizon glow line — bright cyan bar at the vanishing point */}
          <mesh position={[0, 0.6, -20]}>
            <planeGeometry args={[30, 0.08]} />
            <meshBasicMaterial color="#00CCFF" transparent opacity={0.7} />
          </mesh>
          <pointLight position={[0, 0.6, -20]} intensity={1.5} color="#00BBFF" distance={15} />
          {/* Distant vehicle ahead — detected by sensors */}
          <DistantVehicle />
          {/* Sensor particles — floating LiDAR points */}
          <SensorParticles />
          {/* Contact shadows under vehicle */}
          <ContactShadows position={[0, 0.001, 0]} opacity={0.3} scale={6.5} blur={2.4} far={2} resolution={256} color="#004466" />
        </>
      ) : null}
    </>
  );
}

export function Vehicle3DView(props: Props) {
  const width = props.width ?? 320;
  const height = props.height ?? Math.round(width * 0.62);
  return (
    <View style={[styles.wrap, { width, height }]} pointerEvents={props.interactive ? "auto" : "none"}>
      <Canvas
        shadows="basic"
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.3;
        }}
        camera={{ fov: 36, position: [0, 2.6, 7.5], near: 0.1, far: 80 }}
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
