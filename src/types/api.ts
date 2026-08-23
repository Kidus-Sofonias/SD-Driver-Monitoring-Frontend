export type ApiEnvelope<T> = {
  message_key: string;
  data: T;
  errors?: Array<Record<string, unknown>> | null;
  request_id?: string | null;
};

export type User = {
  id: string;
  email: string;
  role: string;
  is_admin: boolean;
};

export type AdminDriver = {
  id: string;
  email: string;
  role: string;
  trip_count: number;
  latest_trip_at?: string | null;
};

export type PartnerKeyCreateInput = {
  organization_name: string;
  organization_slug: string;
  key_name: string;
};

export type PartnerKeyCreateResponse = {
  organization_id: string;
  api_key_id: string;
  api_key: string;
  warning: string;
};

export type PartnerKeySummary = {
  id: string;
  organization_id: string;
  name: string;
  key_prefix: string;
  active: boolean;
  created_at: string;
  last_used_at?: string | null;
};

export type OrganizationSummary = {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  created_at: string;
  driver_count: number;
  trip_count: number;
  active_key_count: number;
  latest_trip_at?: string | null;
};

export type DriverTrendPoint = {
  period_start: string;
  period_end: string;
  label: string;
  average_score: number | null;
  trip_count: number;
  high_risk_trip_count: number;
};

export type DriverTrendSnapshot = {
  label: string;
  average_score: number | null;
  trip_count: number;
  high_risk_trip_count: number;
};

export type DriverTrendWindow = {
  current: DriverTrendSnapshot;
  previous: DriverTrendSnapshot;
  delta_score: number | null;
  direction: "up" | "down" | "flat";
  points: DriverTrendPoint[];
};

export type DriverInsights = {
  driver_id: string;
  driver_email: string;
  overall_average_score: number | null;
  scored_trip_count: number;
  high_risk_trip_count: number;
  weekly: DriverTrendWindow;
  monthly: DriverTrendWindow;
};

export type TokenData = {
  access_token: string;
  token_type: string;
  expires_in_seconds: number;
  /** Wall-clock ms when the token was issued (set client-side for refresh). */
  issued_at_ms?: number;
};

export type AuthPayload = {
  user: User;
  token: TokenData;
};

export type HealthPayload = {
  service: string;
  env: string;
  version: string;
};

export type DrivingEvent = {
  id: number;
  trip_id: string;
  event_type: string;
  value: number;
  occurred_at?: string | null;
  lat?: number | null;
  lon?: number | null;
  created_at: string;
};

export type Trip = {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string | null;
  status: string;
  score?: number | null;
  risk_level?: string | null;
  risk_probability?: number | null;
  confidence?: number | null;
  confidence_band?: string | null;
  confidence_display?: string | null;
  feature_version?: string | null;
  model_version?: string | null;
  processed_at?: string | null;
};

export type TripDetail = Trip & {
  decision_source?: string | null;
  raw_deleted?: boolean | null;
  already_processed?: boolean | null;
  ml_blend_weight?: number | null;
  reasons: string[];
  events: DrivingEvent[];
  breakdown: Record<string, unknown>;
  trip_features: Record<string, unknown>;
  events_generated?: number | null;
};

export type FinalizeTrip = {
  trip_id: string;
  score: number | null;
  risk_level?: string | null;
  risk_probability?: number | null;
  ml_blend_weight?: number | null;
  confidence?: number | null;
  confidence_band?: string | null;
  confidence_display?: string | null;
  model_version?: string | null;
  feature_version?: string | null;
  decision_source?: string | null;
  processing_timestamp?: string | null;
  raw_deleted?: boolean | null;
  already_processed?: boolean | null;
  reasons: string[];
  events: DrivingEvent[];
  breakdown: Record<string, unknown>;
  trip_features: Record<string, unknown>;
  events_generated?: number | null;
};

export type ReviewDashboardItem = {
  trip_id: string;
  driver_user_id?: string | null;
  driver_email?: string | null;
  score?: number | null;
  risk_level?: string | null;
  risk_probability?: number | null;
  ml_blend_weight?: number | null;
  confidence?: number | null;
  confidence_band?: string | null;
  confidence_display?: string | null;
  rule_score?: number | null;
  predicted_label?: number | null;
  reasons: string[];
  generated_events: DrivingEvent[];
  trip_events: DrivingEvent[];
  generated_event_count: number;
  trip_event_count: number;
  review_label?: number | null;
  review_label_source?: string | null;
  review_disagrees_with_prediction?: boolean | null;
  model_version?: string | null;
  feature_version?: string | null;
  processed_at?: string | null;
  reviewed_at?: string | null;
};

export type ReviewTrip = {
  trip_id: string;
  driver_user_id?: string | null;
  driver_email?: string | null;
  status?: string | null;
  score?: number | null;
  risk_level?: string | null;
  risk_probability?: number | null;
  ml_blend_weight?: number | null;
  confidence?: number | null;
  confidence_band?: string | null;
  confidence_display?: string | null;
  feature_version?: string | null;
  model_version?: string | null;
  processed_at?: string | null;
  trip_features: Record<string, unknown>;
  rule_score?: number | null;
  ml_prediction?: number | null;
  predicted_label?: number | null;
  reasons: string[];
  events: DrivingEvent[];
  reviewed_label?: number | null;
  reviewed_label_source?: string | null;
  review_disagrees_with_prediction?: boolean | null;
  review_notes?: string | null;
  reviewed_at?: string | null;
};

export type TripRoutePoint = {
  ts: string;
  lat: number;
  lon: number;
  speed_mps?: number | null;
  accuracy_m?: number | null;
};

export type TripRoute = {
  trip_id: string;
  driver_user_id: string;
  point_count: number;
  points: TripRoutePoint[];
  snapped_points?: TripRoutePoint[];
  snapped_source?: string | null;
  snapped_status?: string | null;
};

export type SensorSample = {
  timestamp: string;
  speed: number | null;
  lat: number;
  lon: number;
  accuracy_m: number;
  altitude_m?: number | null;
  ax: number;
  ay: number;
  az: number;
  gx: number;
  gy: number;
  gz: number;
  /** True while the phone is being handled (picked up / adjusted). */
  phone_handling?: boolean;
};

export type TripSample = {
  ts: string;
  speed_mps?: number | null;
  lat?: number | null;
  lon?: number | null;
  gz?: number | null;
  az?: number | null;
  gx?: number | null;
};

export type TripSampleCount = {
  trip_id: string;
  count: number;
};

export type AdminLiveTrip = {
  trip_id: string;
  driver_user_id: string;
  driver_email: string | null;
  vehicle_category?: string | null;
  started_at: string | null;
  elapsed_s: number;
  latest: {
    ts: string | null;
    speed_mps: number | null;
    lat: number | null;
    lon: number | null;
    accuracy_m: number | null;
    accel_mag_mps2: number | null;
    longitudinal_accel_mps2: number | null;
    lateral_accel_mps2: number | null;
    vertical_accel_mps2: number | null;
  };
  samples_uploaded: number;
  event_counts: Record<string, number>;
  event_total: number;
  live_score: {
    score: number;
    risk_level: "low" | "medium" | "high";
    penalties: Record<string, number>;
    density_penalty: number;
    provisional: boolean;
    scoring_version: string;
  };
  connection_status: "live" | "stale" | "disconnected";
  last_sample_age_s: number | null;
};

export type TripTelemetry = {
  trip_id: string;
  status: string;
  vehicle_category?: string | null;
  started_at: string | null;
  elapsed_s: number;
  samples_uploaded: number;
  latest: {
    ts: string | null;
    speed_mps: number | null;
    lat: number | null;
    lon: number | null;
    accuracy_m: number | null;
    accel_mag_mps2: number | null;
    longitudinal_accel_mps2: number | null;
    lateral_accel_mps2: number | null;
    vertical_accel_mps2: number | null;
  };
  live_score: {
    score: number;
    risk_level: "low" | "medium" | "high";
    penalties: Record<string, number>;
    density_penalty: number;
    provisional: boolean;
    scoring_version: string;
  };
  event_counts: Record<string, number>;
  event_total: number;
  recent_alerts: LiveAlertMessage[];
};

export type TripSample = {
  ts: string;
  speed_mps: number | null;
  lat: number | null;
  lon: number | null;
  accuracy_m: number | null;
  ax: number | null;
  ay: number | null;
  az: number | null;
  gz: number | null;
};

export type TripSamples = {
  trip_id: string;
  count: number;
  samples: TripSample[];
};

export type WeatherCurrent = {
  ts: string | null;
  temp_c: number | null;
  apparent_temp_c: number | null;
  humidity_pct: number | null;
  precip_mm: number | null;
  wind_kph: number | null;
  weather_code: number | null;
  weather_label: string | null;
  is_day: number | null;
};

export type WeatherForecastDay = {
  date: string;
  code: number | null;
  t_max_c: number | null;
  t_min_c: number | null;
  precip_prob_pct: number | null;
};

export type WeatherPayload = {
  lat: number;
  lon: number;
  source: string;
  timezone: string | null;
  cached: boolean;
  stale: boolean;
  current: WeatherCurrent;
  forecast: WeatherForecastDay[];
};

export type LiveAlertEvent = {
  event_type: string;
  value: number;
  occurred_at?: string | null;
  lat?: number | null;
  lon?: number | null;
};

export type AccidentSignals = {
  strong_impact: boolean;
  speed_collapse: boolean;
  no_movement: boolean;
  repeated_impacts: boolean;
};

export type LiveAlertMessage = {
  type: "connected" | "event_alert" | "accident_alert" | "ping";
  trip_id?: string | null;
  event?: LiveAlertEvent | null;
  sent_at?: string | null;
  // accident_alert fields
  occurred_at?: string | null;
  lat?: number | null;
  lon?: number | null;
  confidence?: number | null;
  max_accel_mps2?: number | null;
  speed_at_impact_mps?: number | null;
  signals?: AccidentSignals | null;
};

export type Session = {
  user: User;
  token: TokenData;
};

export type VehicleCategoryOption = {
  key: string;
  label: string;
  mass_kg: string;
};

export type VehicleProfile = {
  id: string;
  user_id: string;
  category: string;
  make_model?: string | null;
  size_class?: string | null;
  drive_type?: string | null;
  transmission?: string | null;
  phone_placement?: string | null;
  load_level?: string | null;
  road_context?: string | null;
  mass_kg?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  thresholds: Record<string, number>;
};

export type VehicleProfileInput = {
  category: string;
  make_model?: string | null;
  size_class?: string | null;
  drive_type?: string | null;
  transmission?: string | null;
  phone_placement?: string | null;
  load_level?: string | null;
  road_context?: string | null;
  mass_kg?: number | null;
};
