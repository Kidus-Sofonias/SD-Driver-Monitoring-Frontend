import AsyncStorage from "@react-native-async-storage/async-storage";

import type { SensorSample, Session } from "../types/api";

const SESSION_KEY = "safe-driving/session";
const API_URL_KEY = "safe-driving/api-url";
const THEME_KEY = "safe-driving/theme-mode";
const LANGUAGE_KEY = "safe-driving/language-mode";
const DISMISSED_PENDING_TRIPS_KEY = "safe-driving/dismissed-pending-trips";
const SENSOR_BUFFER_KEY = "safe-driving/sensor-buffer";
const REFRESH_CREDENTIALS_KEY = "safe-driving/refresh-credentials";
const TRIP_DETECTION_ENABLED_KEY = "safe-driving/trip-detection-enabled";

export async function saveSession(session: Session | null) {
  if (!session) {
    await AsyncStorage.removeItem(SESSION_KEY);
    return;
  }
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function loadSession(): Promise<Session | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  return raw ? (JSON.parse(raw) as Session) : null;
}

export async function saveApiBaseUrl(url: string) {
  await AsyncStorage.setItem(API_URL_KEY, url);
}

export async function loadApiBaseUrl(): Promise<string | null> {
  return AsyncStorage.getItem(API_URL_KEY);
}

export async function saveThemeMode(mode: "light" | "dark") {
  await AsyncStorage.setItem(THEME_KEY, mode);
}

export async function loadThemeMode(): Promise<"light" | "dark" | null> {
  const raw = await AsyncStorage.getItem(THEME_KEY);
  return raw === "light" || raw === "dark" ? raw : null;
}

export async function saveLanguageMode(mode: "en" | "am" | "om") {
  await AsyncStorage.setItem(LANGUAGE_KEY, mode);
}

export async function loadLanguageMode(): Promise<"en" | "am" | "om" | null> {
  const raw = await AsyncStorage.getItem(LANGUAGE_KEY);
  return raw === "en" || raw === "am" || raw === "om" ? raw : null;
}

export async function saveDismissedPendingTripIds(tripIds: string[]) {
  await AsyncStorage.setItem(DISMISSED_PENDING_TRIPS_KEY, JSON.stringify(tripIds));
}

export async function loadDismissedPendingTripIds(): Promise<string[]> {
  const raw = await AsyncStorage.getItem(DISMISSED_PENDING_TRIPS_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string") : [];
  } catch {
    return [];
  }
}

export async function saveSensorBuffer(samples: SensorSample[]) {
  if (samples.length === 0) {
    return;
  }
  await AsyncStorage.setItem(SENSOR_BUFFER_KEY, JSON.stringify(samples));
}

export async function loadSensorBuffer(): Promise<SensorSample[]> {
  const raw = await AsyncStorage.getItem(SENSOR_BUFFER_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function clearSensorBuffer() {
  await AsyncStorage.removeItem(SENSOR_BUFFER_KEY);
}

export async function saveTripDetectionEnabled(enabled: boolean) {
  await AsyncStorage.setItem(TRIP_DETECTION_ENABLED_KEY, enabled ? "true" : "false");
}

export async function loadTripDetectionEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(TRIP_DETECTION_ENABLED_KEY)) === "true";
}

// ── Token refresh credentials ─────────────────────────────────────
// Stored silently at login so the app can re-authenticate before the
// 14-day JWT expires, keeping drivers and admins signed in.

export async function saveRefreshCredentials(email: string, password: string) {
  await AsyncStorage.setItem(
    REFRESH_CREDENTIALS_KEY,
    JSON.stringify({ email, password })
  );
}

export async function loadRefreshCredentials(): Promise<{ email: string; password: string } | null> {
  const raw = await AsyncStorage.getItem(REFRESH_CREDENTIALS_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.email && parsed?.password) return parsed;
    return null;
  } catch {
    return null;
  }
}

export async function clearRefreshCredentials() {
  await AsyncStorage.removeItem(REFRESH_CREDENTIALS_KEY);
}
