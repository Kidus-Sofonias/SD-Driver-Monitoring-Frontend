import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { Alert, Platform } from "react-native";
import * as TaskManager from "expo-task-manager";

export const TRIP_DETECTION_TASK = "safe-driving-trip-detection";

const ACTIVE_TRIP_KEY = "safe-driving/detection-active-trip";
const MOVING_START_KEY = "safe-driving/detection-moving-start";
const START_NOTIFIED_KEY = "safe-driving/detection-start-notified";
const STOPPING_START_KEY = "safe-driving/detection-stopping-start";
const STOP_NOTIFIED_KEY = "safe-driving/detection-stop-notified";
const PENDING_START_CONFIRM_KEY = "safe-driving/detection-pending-start-confirm";
const PENDING_END_CONFIRM_KEY = "safe-driving/detection-pending-end-confirm";

export const TRIP_DETECTION_START_SPEED_MPS = 4.17;
export const TRIP_DETECTION_STOP_SPEED_MPS = 0.83;
export const TRIP_DETECTION_START_CONFIRM_MS = 60_000;
export const TRIP_DETECTION_STOP_CONFIRM_MS = 3 * 60_000;
export const TRIP_DETECTION_MAX_GPS_ACCURACY_M = 40;

type TripDetectionCallbacks = {
  onStartConfirmed: () => void;
  onEndConfirmed: () => void;
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function scheduleNotification(title: string, body: string) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, priority: Notifications.AndroidNotificationPriority.HIGH },
    trigger: null,
  });
}

TaskManager.defineTask(TRIP_DETECTION_TASK, async ({ data, error }) => {
  if (error || !data) return;
  const locations = (data as { locations?: Location.LocationObject[] }).locations ?? [];
  if (locations.length === 0) return;

  const location = locations[locations.length - 1];
  const now = Date.now();
  const speed = typeof location.coords.speed === "number" && location.coords.speed >= 0
    ? location.coords.speed
    : 0;
  const accuracy = location.coords.accuracy ?? 999;
  const active = (await AsyncStorage.getItem(ACTIVE_TRIP_KEY)) === "true";

  if (accuracy > TRIP_DETECTION_MAX_GPS_ACCURACY_M) {
    await AsyncStorage.removeItem(MOVING_START_KEY);
    await AsyncStorage.removeItem(STOPPING_START_KEY);
    return;
  }

  if (!active) {
    await AsyncStorage.removeItem(STOPPING_START_KEY);
    await AsyncStorage.removeItem(STOP_NOTIFIED_KEY);

    if (speed >= TRIP_DETECTION_START_SPEED_MPS) {
      const rawStart = await AsyncStorage.getItem(MOVING_START_KEY);
      const firstMovingAt = rawStart ? Number(rawStart) : now;
      await AsyncStorage.setItem(MOVING_START_KEY, String(firstMovingAt));
      const wasNotified = (await AsyncStorage.getItem(START_NOTIFIED_KEY)) === "true";

      if (!wasNotified && now - firstMovingAt >= TRIP_DETECTION_START_CONFIRM_MS) {
        await AsyncStorage.setItem(START_NOTIFIED_KEY, "true");
        await AsyncStorage.setItem(PENDING_START_CONFIRM_KEY, "true");
        await scheduleNotification(
          "Trip detected",
          "We detected that you started moving. Open Drive Pulse to confirm the trip."
        );
      }
    } else {
      await AsyncStorage.removeItem(MOVING_START_KEY);
      await AsyncStorage.removeItem(START_NOTIFIED_KEY);
    }
    return;
  }

  await AsyncStorage.removeItem(MOVING_START_KEY);
  await AsyncStorage.removeItem(START_NOTIFIED_KEY);

  if (speed <= TRIP_DETECTION_STOP_SPEED_MPS) {
    const rawStart = await AsyncStorage.getItem(STOPPING_START_KEY);
    const firstStoppedAt = rawStart ? Number(rawStart) : now;
    await AsyncStorage.setItem(STOPPING_START_KEY, String(firstStoppedAt));
    const wasNotified = (await AsyncStorage.getItem(STOP_NOTIFIED_KEY)) === "true";

    if (!wasNotified && now - firstStoppedAt >= TRIP_DETECTION_STOP_CONFIRM_MS) {
      await AsyncStorage.setItem(STOP_NOTIFIED_KEY, "true");
      await AsyncStorage.setItem(PENDING_END_CONFIRM_KEY, "true");
      await scheduleNotification(
        "Trip stopping",
        "We detected that your vehicle has stopped. Open Drive Pulse to confirm trip end."
      );
    }
  } else {
    await AsyncStorage.removeItem(STOPPING_START_KEY);
    await AsyncStorage.removeItem(STOP_NOTIFIED_KEY);
  }
});

export class TripDetectionService {
  private locationSubscription: Location.LocationSubscription | null = null;
  private activeTrip = false;
  private callbacks: TripDetectionCallbacks | null = null;
  private movingStartAt: number | null = null;
  private stoppedStartAt: number | null = null;
  private startPromptShown = false;
  private stopPromptShown = false;

  setActiveTrip(active: boolean) {
    this.activeTrip = active;
    void AsyncStorage.setItem(ACTIVE_TRIP_KEY, active ? "true" : "false");
    if (!active) {
      this.stoppedStartAt = null;
      this.stopPromptShown = false;
      void AsyncStorage.removeItem(PENDING_END_CONFIRM_KEY);
    } else {
      this.movingStartAt = null;
      this.startPromptShown = false;
      void AsyncStorage.removeItem(PENDING_START_CONFIRM_KEY);
    }
  }

  async start(callbacks: TripDetectionCallbacks): Promise<{ enabled: boolean; error?: string }> {
    this.callbacks = callbacks;

    if (Platform.OS === "web") {
      return { enabled: false, error: "Automatic trip detection is available on Android and iOS only." };
    }

    const foreground = await Location.requestForegroundPermissionsAsync();
    if (!foreground.granted) {
      return { enabled: false, error: "Location permission is required for trip detection." };
    }

    await Notifications.requestPermissionsAsync();

    if (Platform.OS === "android") {
      const background = await Location.requestBackgroundPermissionsAsync();
      if (!background.granted) {
        return { enabled: false, error: "Background location permission is required for automatic detection." };
      }
    }

    await this.stop();

    this.locationSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 15_000,
        distanceInterval: 25,
        mayShowUserSettingsDialog: true,
      },
      (location) => this.onLocation(location)
    );

    if (!(await Location.hasStartedLocationUpdatesAsync(TRIP_DETECTION_TASK))) {
      await Location.startLocationUpdatesAsync(TRIP_DETECTION_TASK, {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 15_000,
        distanceInterval: 25,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: Platform.OS === "android"
          ? {
              notificationTitle: "Drive Pulse trip detection",
              notificationBody: "Monitoring for trip start and stop.",
            }
          : undefined,
      });
    }

    if ((await AsyncStorage.getItem(PENDING_START_CONFIRM_KEY)) === "true") {
      await AsyncStorage.removeItem(PENDING_START_CONFIRM_KEY);
      this.promptTripStart();
    } else if ((await AsyncStorage.getItem(PENDING_END_CONFIRM_KEY)) === "true") {
      await AsyncStorage.removeItem(PENDING_END_CONFIRM_KEY);
      this.promptTripEnd();
    }

    return { enabled: true };
  }

  async stop() {
    this.locationSubscription?.remove();
    this.locationSubscription = null;

    if (await Location.hasStartedLocationUpdatesAsync(TRIP_DETECTION_TASK)) {
      await Location.stopLocationUpdatesAsync(TRIP_DETECTION_TASK);
    }
  }

  private onLocation(location: Location.LocationObject) {
    const now = Date.now();
    const accuracy = location.coords.accuracy ?? 999;
    if (accuracy > TRIP_DETECTION_MAX_GPS_ACCURACY_M) {
      this.movingStartAt = null;
      this.stoppedStartAt = null;
      return;
    }

    const speed = typeof location.coords.speed === "number" && location.coords.speed >= 0
      ? location.coords.speed
      : 0;

    if (!this.activeTrip) {
      this.stoppedStartAt = null;
      this.stopPromptShown = false;

      if (speed >= TRIP_DETECTION_START_SPEED_MPS) {
        this.movingStartAt ??= now;
        if (!this.startPromptShown && now - this.movingStartAt >= TRIP_DETECTION_START_CONFIRM_MS) {
          this.startPromptShown = true;
          this.promptTripStart();
        }
      } else {
        this.movingStartAt = null;
        this.startPromptShown = false;
      }
      return;
    }

    this.movingStartAt = null;
    this.startPromptShown = false;

    if (speed <= TRIP_DETECTION_STOP_SPEED_MPS) {
      this.stoppedStartAt ??= now;
      if (!this.stopPromptShown && now - this.stoppedStartAt >= TRIP_DETECTION_STOP_CONFIRM_MS) {
        this.stopPromptShown = true;
        this.promptTripEnd();
      }
    } else {
      this.stoppedStartAt = null;
      this.stopPromptShown = false;
    }
  }

  private promptTripStart() {
    void scheduleNotification(
      "Trip detected",
      "We detected that you started moving. Confirm the trip in Drive Pulse."
    );
    Alert.alert(
      "Trip detected",
      "Did you start driving?",
      [
        { text: "Not now", style: "cancel" },
        { text: "Start trip", onPress: () => this.callbacks?.onStartConfirmed() },
      ],
      { cancelable: true }
    );
  }

  private promptTripEnd() {
    void scheduleNotification(
      "Trip stopping",
      "We detected that your vehicle stopped. Confirm the end of the trip."
    );
    Alert.alert(
      "Trip stopped",
      "Did you finish this trip?",
      [
        { text: "Still driving", style: "cancel" },
        { text: "End trip", onPress: () => this.callbacks?.onEndConfirmed(), style: "destructive" },
      ],
      { cancelable: true }
    );
  }
}

