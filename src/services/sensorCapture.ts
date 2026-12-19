import * as Location from "expo-location";
import { Accelerometer, Gyroscope, type AccelerometerMeasurement, type GyroscopeMeasurement } from "expo-sensors";
import { Platform } from "react-native";

import { PhoneHandlingDetector, type PhonePlacement } from "./phoneHandling";
import { SENSOR_GPS_INTERVAL_MS, SENSOR_MOTION_INTERVAL_MS, SENSOR_DISTANCE_INTERVAL_M } from "../config/constants";
import type { SensorSample } from "../types/api";
import { saveSensorBuffer, loadSensorBuffer, clearSensorBuffer } from "../lib/storage";

export type SensorCaptureMode = "idle" | "live";

export type SensorCaptureSnapshot = {
  mode: SensorCaptureMode;
  collecting: boolean;
  bufferedCount: number;
  lastSampleAt: string | null;
  handlingActive: boolean;
};

type Removable = { remove: () => void };

export class PhoneSensorCollector {
  private samples: SensorSample[] = [];
  private mode: SensorCaptureMode = "idle";
  private collecting = false;
  private lastSampleAt: string | null = null;
  private lastAccelerometer: AccelerometerMeasurement | null = null;
  private lastGyroscope: GyroscopeMeasurement | null = null;
  private locationSubscription: Location.LocationSubscription | null = null;
  private accelerometerSubscription: Removable | null = null;
  private gyroscopeSubscription: Removable | null = null;
  private sampleSequence = 0;
  private handlingDetector = new PhoneHandlingDetector();
  private handlingActive = false;
  private handlingActiveUntil = 0;

  snapshot(): SensorCaptureSnapshot {
    return {
      mode: this.mode,
      collecting: this.collecting,
      bufferedCount: this.samples.length,
      lastSampleAt: this.lastSampleAt,
      handlingActive: Date.now() < this.handlingActiveUntil && this.handlingActive,
    };
  }

  setPhonePlacement(placement: string | null | undefined): void {
    this.handlingDetector.setPhonePlacement(placement as PhonePlacement | null | undefined);
  }

  async start(): Promise<SensorCaptureSnapshot> {
    if (this.collecting) return this.snapshot();

    this.collecting = true;
    this.sampleSequence = 0;

    try {
      const savedSamples = await loadSensorBuffer();
      if (savedSamples.length > 0) {
        this.samples = savedSamples;
        this.lastSampleAt = savedSamples[savedSamples.length - 1]?.timestamp ?? null;
      }
    } catch {
      // Ignore buffer restoration errors.
    }

    if (Platform.OS === "web") {
      this.collecting = false;
      this.mode = "idle";
      return this.snapshot();
    }

    let permissionsOk = false;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      permissionsOk = permission.granted && servicesEnabled;
    } catch {
      permissionsOk = false;
    }

    if (!permissionsOk) {
      this.collecting = false;
      this.mode = "idle";
      return this.snapshot();
    }

    const [accelerometerAvailable, gyroscopeAvailable] = await Promise.all([
      Accelerometer.isAvailableAsync().catch(() => false),
      Gyroscope.isAvailableAsync().catch(() => false),
    ]);

    if (accelerometerAvailable) {
      try {
        Accelerometer.setUpdateInterval(SENSOR_MOTION_INTERVAL_MS);
        this.accelerometerSubscription = Accelerometer.addListener((reading) => {
          this.lastAccelerometer = reading;
        });
      } catch {
        // Continue without accelerometer data.
      }
    }

    if (gyroscopeAvailable) {
      try {
        Gyroscope.setUpdateInterval(SENSOR_MOTION_INTERVAL_MS);
        this.gyroscopeSubscription = Gyroscope.addListener((reading) => {
          this.lastGyroscope = reading;
        });
      } catch {
        // Continue without gyroscope data.
      }
    }

    try {
      this.locationSubscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: SENSOR_GPS_INTERVAL_MS,
          distanceInterval: SENSOR_DISTANCE_INTERVAL_M,
          mayShowUserSettingsDialog: true,
        },
        (location) => {
          const timestamp = new Date(location.timestamp).toISOString();
          this.sampleSequence += 1;
          const handling = this.handlingDetector.update(
            {
              ax: this.lastAccelerometer?.x ?? 0,
              ay: this.lastAccelerometer?.y ?? 0,
              az: this.lastAccelerometer?.z ?? 0,
              gx: this.lastGyroscope?.x ?? 0,
              gy: this.lastGyroscope?.y ?? 0,
              gz: this.lastGyroscope?.z ?? 0,
            },
            Date.now()
          );

          if (handling) {
            this.handlingActive = true;
            this.handlingActiveUntil = Date.now() + 4000;
          } else if (Date.now() > this.handlingActiveUntil) {
            this.handlingActive = false;
          }

          this.samples.push({
            timestamp,
            speed: location.coords.speed ?? null,
            lat: location.coords.latitude,
            lon: location.coords.longitude,
            accuracy_m: location.coords.accuracy ?? 0,
            altitude_m: location.coords.altitude ?? null,
            ax: this.lastAccelerometer?.x ?? 0,
            ay: this.lastAccelerometer?.y ?? 0,
            az: this.lastAccelerometer?.z ?? 0,
            gx: this.lastGyroscope?.x ?? 0,
            gy: this.lastGyroscope?.y ?? 0,
            gz: this.lastGyroscope?.z ?? 0,
            phone_handling: handling ? true : undefined,
          });
          this.lastSampleAt = timestamp;

          if (this.sampleSequence % 10 === 0) {
            saveSensorBuffer(this.samples).catch(() => {});
          }
        }
      );
      this.mode = "live";
    } catch {
      await this.stopSubscriptions();
      this.collecting = false;
      this.mode = "idle";
    }

    return this.snapshot();
  }

  drainSamples(): SensorSample[] {
    const drained = [...this.samples];
    this.samples = [];
    if (drained.length > 0) clearSensorBuffer().catch(() => {});
    return drained;
  }

  addRestoredSamples(samples: SensorSample[]): SensorCaptureSnapshot {
    if (!samples.length) return this.snapshot();
    this.samples = [...samples, ...this.samples];
    this.lastSampleAt = this.samples[this.samples.length - 1]?.timestamp ?? this.lastSampleAt;
    saveSensorBuffer(this.samples).catch(() => {});
    return this.snapshot();
  }

  async stop(): Promise<SensorCaptureSnapshot> {
    if (this.samples.length > 0) await saveSensorBuffer(this.samples);
    await this.stopSubscriptions();
    this.collecting = false;
    this.mode = "idle";
    this.sampleSequence = 0;
    this.handlingDetector.reset();
    this.handlingActive = false;
    this.handlingActiveUntil = 0;
    return this.snapshot();
  }

  private async stopSubscriptions() {
    this.locationSubscription?.remove();
    this.locationSubscription = null;
    this.accelerometerSubscription?.remove();
    this.accelerometerSubscription = null;
    this.gyroscopeSubscription?.remove();
    this.gyroscopeSubscription = null;
  }
}

export function createPhoneSensorCollector() {
  return new PhoneSensorCollector();
}

