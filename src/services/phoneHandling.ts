// File role: Local phone-handling detector — distinguishes "the phone is being
// picked up / adjusted" from "the phone is sitting in the vehicle".
// Connects to: react-native sensor readings via the sensor collector.
// Key symbols: PhoneHandlingDetector.
//
// Honest scope: a phone IMU alone cannot *prove* the driver touched the phone
// (the signal is a heuristic, not a camera). But a pickup/adjustment has a
// distinctive signature that driving rarely produces while the phone stays
// put in a holder/pocket:
//
//   1. Linear-accel jolt  — |a| swings far from gravity (drop toward ~0g or
//      spike above ~2.2g) in a way vehicle body motion never does.
//   2. Orientation shift  — the gravity vector direction rotates sharply and
//      stays rotated (phone tilted/repositioned).
//   3. Rotation burst     — gyroscope magnitude spikes well above cornering
//      yaw rates.
//
// Each trigger arms the detector; it latches for HANDLING_LATCH_MS so a
// 2-second pickup produces one clean flagged window instead of per-sample
// flicker. False positives are possible (hard braking can jolt the phone in
// a loose mount), so the flag only suppresses *event detection* on those
// samples — it never stops recording.

const HANDLING_LATCH_MS = 2500;
const CALM_REFERENCE_INTERVAL_MS = 8000;

const JOLT_ACCEL_HIGH_G = 2.2;
const JOLT_ACCEL_LOW_G = 0.25;
const ORIENTATION_SHIFT_RAD = 0.65; // ~37°
const ROTATION_BURST_RAD_S = 4.2;

// Where the phone lives while driving changes how much motion is "normal".
// A phone in a fixed dashboard mount barely moves; one in a pocket or lap
// moves with the driver's body. Thresholds are scaled per placement so a
// pocket phone doesn't spam the warning while a mounted phone still catches
// a real grab. mount_dashboard = 1.0 (baseline).
export type PhonePlacement = "mount_dashboard" | "cupholder" | "pocket" | "lap";

const PLACEMENT_SCALE: Record<PhonePlacement, number> = {
  mount_dashboard: 1.0,
  cupholder: 1.15, // loose holder rattles — a bit more tolerant
  lap: 1.3, // phone on the lap moves with the body
  pocket: 1.4, // most body motion — much more tolerant
};

type Reading = { ax?: number; ay?: number; az?: number; gx?: number; gy?: number; gz?: number };

export class PhoneHandlingDetector {
  private latchedUntil = 0;
  private calmUntil = 0;
  private refGravity: { x: number; y: number; z: number } | null = null;
  private scale = 1.0;

  /** Tune thresholds for where the phone is kept while driving. */
  setPhonePlacement(placement: PhonePlacement | null | undefined): void {
    this.scale = placement ? PLACEMENT_SCALE[placement] ?? 1.0 : 1.0;
  }

  /** Feed one sensor reading (accel in g, gyro in rad/s) and get a bool. */
  update(reading: Reading, nowMs: number): boolean {
    const s = this.scale;
    const joltHigh = JOLT_ACCEL_HIGH_G * s;
    const joltLow = JOLT_ACCEL_LOW_G / s;
    const rotBurst = ROTATION_BURST_RAD_S * s;
    const accel = [reading.ax ?? 0, reading.ay ?? 0, reading.az ?? 0];
    const gyro = [reading.gx ?? 0, reading.gy ?? 0, reading.gz ?? 0];

    const mag = Math.sqrt(accel[0] ** 2 + accel[1] ** 2 + accel[2] ** 2);
    const gyroMag = Math.sqrt(gyro[0] ** 2 + gyro[1] ** 2 + gyro[2] ** 2);

    // Latch: once triggered, keep flagging for a short window.
    if (nowMs < this.latchedUntil) {
      return true;
    }

    let triggered = false;

    // 1. Linear-accel jolt: |a| far from gravity means the phone was
    //    thrown/grabbed — the vehicle can't do this while the phone is still.
    if (mag > joltHigh || mag < joltLow) {
      triggered = true;
    }

    // 2. Orientation shift vs the calm gravity reference.
    const magG = Math.sqrt(
      (this.refGravity?.x ?? 0) ** 2 + (this.refGravity?.y ?? 0) ** 2 + (this.refGravity?.z ?? 0) ** 2
    );
    if (this.refGravity && magG > 0.5 && mag > 0.5) {
      const dot =
        (accel[0] * this.refGravity.x + accel[1] * this.refGravity.y + accel[2] * this.refGravity.z) / (magG * mag);
      const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
      if (angle > ORIENTATION_SHIFT_RAD) {
        triggered = true;
      }
    }

    // 3. Rotation burst: sharp rotation spikes above any driving maneuver.
    if (gyroMag > rotBurst) {
      triggered = true;
    }

    // Refresh the calm reference only when no handling is suspected, so a
    // pickup doesn't corrupt the baseline.
    if (nowMs >= this.calmUntil) {
      if (!triggered) {
        this.refGravity = { x: accel[0], y: accel[1], z: accel[2] };
      }
      this.calmUntil = nowMs + CALM_REFERENCE_INTERVAL_MS;
    }

    if (triggered) {
      this.latchedUntil = nowMs + HANDLING_LATCH_MS;
      return true;
    }
    return false;
  }

  reset(): void {
    this.latchedUntil = 0;
    this.calmUntil = 0;
    this.refGravity = null;
  }
}
