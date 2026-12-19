import { useApp } from "../state/AppContext";

export type LanguageMode = "en" | "am" | "om";

export type TranslationKey =
  | "home"
  | "drivers"
  | "driver_record"
  | "workspace"
  | "app_tagline"
  | "active_trip"
  | "trip_results"
  | "trip_history"
  | "trip_details"
  | "download_trip_data"
  | "download_failed"
  | "data_exports"
  | "app_backup_title"
  | "download_app_backup"
  | "app_backup_help"
  | "review_dashboard"
  | "settings"
  | "loading_app"
  | "signed_in_as"
  | "driver_account"
  | "theme"
  | "light"
  | "dark"
  | "language"
  | "connection"
  | "connection_saved"
  | "account"
  | "english"
  | "amharic"
  | "oromo"
  | "sign_out"
  | "safe_driving"
  | "sign_in_start"
  | "auth_intro"
  | "login"
  | "register"
  | "email"
  | "password"
  | "driver_email_placeholder"
  | "password_placeholder"
  | "login_to_app"
  | "register_continue"
  | "backend_status"
  | "backend_hidden"
  | "current_backend"
  | "drive_overview"
  | "dashboard_intro"
  | "today_score"
  | "risk"
  | "confidence"
  | "events"
  | "trip_lifecycle"
  | "active_trip_monitor"
  | "trip_in_progress"
  | "ready_to_finalize"
  | "no_active_trip"
  | "elapsed_time"
  | "ended_at"
  | "samples_uploaded"
  | "samples_queued"
  | "sync_status"
  | "live"
  | "paused"
  | "idle"
  | "current_upload_health"
  | "last_sensor_batch"
  | "trip_ready_processing"
  | "start_trip_prompt"
  | "open_trip"
  | "end_trip"
  | "open_active_trip_page"
  | "start_trip"
  | "previous_finalized_trip"
  | "trip_result"
  | "open_results"
  | "no_finalized_trip"
  | "finalize_trip_help"
  | "top_reasons"
  | "recent_trips"
  | "no_finalized_trips_yet"
  | "finalized_trips_history_help"
  | "generated_events"
  | "latest_event_summary"
  | "generated_events_empty"
  | "results_page_empty"
  | "probability"
  | "processed"
  | "no_reasons_yet"
  | "events_empty_after_finalize"
  | "results_quick_read"
  | "results_steady_title"
  | "results_mixed_title"
  | "results_attention_title"
  | "results_no_score_title"
  | "results_steady_help"
  | "results_mixed_help"
  | "results_attention_help"
  | "results_no_score_help"
  | "results_score_scale"
  | "results_signals_count"
  | "results_one_signal"
  | "results_no_signals"
  | "score_out_of_100"
  | "score_learn_more"
  | "score_learn_more_title"
  | "score_learn_more_intro"
  | "score_learn_more_scale_title"
  | "score_learn_more_scale_body"
  | "score_learn_more_signals_title"
  | "score_learn_more_signals_body"
  | "score_learn_more_feedback_title"
  | "score_learn_more_feedback_body"
  | "score_feedback_not_satisfied"
  | "score_feedback_button"
  | "score_feedback_title"
  | "score_feedback_intro"
  | "score_feedback_category"
  | "score_feedback_score_inaccurate"
  | "score_feedback_event_inaccurate"
  | "score_feedback_missing_context"
  | "score_feedback_other"
  | "score_feedback_notes"
  | "score_feedback_placeholder"
  | "score_feedback_send"
  | "score_feedback_sent"
  | "score_feedback_error"
  | "results_show_reasons"
  | "results_hide_reasons"
  | "results_show_events"
  | "results_hide_events"
  | "admin_review_context"
  | "admin_review_context_help"
  | "admin_review_differs"
  | "admin_review_agrees"
  | "admin_review_pending"
  | "admin_model_version"
  | "admin_feature_version"
  | "admin_reviewed_label"
  | "driver_score_feedback"
  | "choose_trip_details"
  | "back_to_history"
  | "reasons"
  | "no_reasons_for_trip"
  | "no_events_for_trip"
  | "backend_settings"
  | "backend_hidden_settings"
  | "connected_health"
  | "refresh_data"
  | "session_theme"
  | "session_theme_help"
  | "finalized_trip_review"
  | "items_need_review"
  | "review_empty"
  | "admin_ops"
  | "driver_safety_command"
  | "admin_dashboard_intro"
  | "trips_tracked"
  | "need_review"
  | "average_score"
  | "average_confidence"
  | "trips_word"
  | "high_risk"
  | "best_driver"
  | "top_performer"
  | "open_latest_trip"
  | "top_performer_help"
  | "drivers_to_watch"
  | "attention_queue"
  | "open_review"
  | "pending_reviews_high_risk"
  | "no_watchlist_pressure"
  | "risk_mix"
  | "fleet_risk_breakdown"
  | "score_distribution"
  | "trips_by_score_band"
  | "recent_activity"
  | "trips_that_just_landed"
  | "waiting"
  | "driver_directory"
  | "manage_fleet_access"
  | "driver_directory_intro"
  | "all_drivers"
  | "active_accounts"
  | "search_drivers"
  | "search_driver_placeholder"
  | "drivers_matching"
  | "trips_recorded"
  | "last_trip"
  | "no_driver_accounts"
  | "no_drivers_match_search"
  | "edit_credentials"
  | "new_password"
  | "leave_blank_keep_password"
  | "cancel"
  | "save"
  | "delete"
  | "delete_driver"
  | "delete_driver_confirm"
  | "driver_deleted_title"
  | "driver_deleted_message"
  | "selected_trip"
  | "trip_review_detail"
  | "trip_id"
  | "predicted_label"
  | "rule_score"
  | "model_influence"
  | "review_notes"
  | "review_notes_placeholder"
  | "mark_safe"
  | "mark_risky"
  | "clear_label"
  | "clear_input"
  | "events_label"
  | "all_trips_history"
  | "no_events"
  | "latest_finalized_trip"
  | "post_analysis_summary"
  | "trip_ended"
  | "trip_driver"
  | "trip_vehicle"
  | "started"
  | "ended"
  | "finalize_trip"
  | "finalize_again"
  | "open_trip_results"
  | "no_active_trip_prompt"
  | "location_access_intro"
  | "location_access_denied"
  | "allow_location"
  | "open_app_settings"
  | "park_before_controls"
  | "score_scale_explanation"
  | "show_location"
  | "hide_location"
  | "confirm_password"
  | "error_title"
  | "input_error_title"
  | "invalid_credentials_error"
  | "email_invalid"
  | "password_required"
  | "password_length_help"
  | "password_mismatch"
  | "driver_signup_help"
  | "driver_first_trip_next"
  | "admin_access_help"
  | "create_driver_account"
  | "more"
  | "pause"
  | "play"
  | "today_summary"
  | "avg_score"
  | "avg_confidence"
  | "trips_analyzed"
  | "open_live_trip"
  | "finalize_workflow"
  | "start_monitoring"
  | "sync_sensor_batch"
  | "uploading_live_samples"
  | "samples_waiting_sync"
  | "last_synced_time"
  | "edit"
  | "overall_score"
  | "scored_trips"
  | "high_risk_trips"
  | "last_trip_label"
  | "improvement_tracking"
  | "driver_trend_graph"
  | "weekly"
  | "monthly"
  | "maximize_graph"
  | "trend_chart_hint"
  | "current_avg"
  | "previous_avg"
  | "trips_in_period"
  | "weekly_trend"
  | "monthly_trend"
  | "last_8_weeks"
  | "last_6_months"
  | "average_safety_score"
  | "trips_in_each_period"
  | "all_driver_trips"
  | "back_to_drivers"
  | "started_time"
  | "finished_time"
  | "score_badge"
  | "no_scored_trips_for_driver"
  | "expanded_analysis"
  | "weekly_graph"
  | "monthly_graph"
  | "close"
  | "choose_driver_from_directory"
  | "live_alerts"
  | "alert_hard_brake"
  | "alert_emergency_brake"
  | "alert_hard_accel"
  | "alert_aggressive_turn"
  | "alert_overspeed"
  | "alert_severe_overspeed"
  | "alert_unstable_motion"
  | "glance_mode"
  | "details_mode"
  | "current_speed"
  | "live_score"
  | "live_telemetry"
  | "live_route"
  | "event_timeline"
  | "weather"
  | "data_source"
  | "device_sensor_data"
  | "last_sample"
  | "weather_provider"
  | "weather_at_latest_location"
  | "weather_at_trip_start"
  | "weather_observed_at"
  | "forecast"
  | "acceleration"
  | "location"
  | "no_gps_fix"
  | "stale_weather"
  | "queue_capped"
  | "offline_queued"
  | "map_and_route"
  | "open_full_map"
  | "gps_points"
  | "average_speed"
  | "provisional_score"
  | "event_counters"
  | "trip_stats"
  | "distance_km"
  | "no_events_yet"
  | "live_fleet"
  | "active_now"
  | "no_active_fleet_trips"
  | "connection_live"
  | "connection_stale"
  | "connection_disconnected"
  | "fleet_alerts"
  | "alert_accident"
  | "accident_confidence"
  | "phone_handling_warning"
  | "phone_handling_hint"
  | "vehicle_setup"
  | "vehicle_setup_help"
  | "vehicle_category"
  | "vehicle_type"
  | "vehicle_type_placeholder"
  | "size_class"
  | "compact"
  | "midsize"
  | "large"
  | "drive_type"
  | "fwd"
  | "rwd"
  | "awd"
  | "four_wd"
  | "save_vehicle"
  | "edit_vehicle"
  | "vehicle_updated"
  | "your_vehicle"
  | "detection_tuning"
  | "detection_tuning_help"
  | "vehicle_mass"
  | "step_of"
  | "back"
  | "next"
  | "finish"
  | "transmission"
  | "auto"
  | "manual"
  | "phone_placement"
  | "mount_dashboard"
  | "cupholder"
  | "pocket"
  | "lap"
  | "phone_placement_help"
  | "load_level"
  | "load_light"
  | "load_normal"
  | "load_heavy"
  | "load_level_help"
  | "road_context"
  | "city"
  | "highway"
  | "mixed"
  | "road_context_help"
  | "step_vehicle_title"
  | "step_vehicle_help"
  | "step_drivetrain_title"
  | "step_drivetrain_help"
  | "step_context_title"
  | "step_context_help"
  | "step_experience_title"
  | "step_experience_help"
  | "step_routine_title"
  | "step_routine_help"
  | "step_sensing_title"
  | "step_sensing_help"
  | "licensed_years"
  | "driving_days_per_week"
  | "weekly_driving_hours"
  | "primary_driving_use"
  | "use_personal"
  | "use_commute"
  | "use_delivery"
  | "use_passenger_service"
  | "use_freight"
  | "use_public_service"
  | "use_other"
  | "typical_time_of_day"
  | "daytime"
  | "nighttime"
  | "road_surface"
  | "surface_paved"
  | "surface_mixed"
  | "surface_unpaved"
  | "safety_training"
  | "training_yes"
  | "training_no"
  | "model_data_choice"
  | "model_data_choice_help"
  | "model_improvement_opt_in"
  | "model_improvement_help"
  | "profile_data_note"
  | "model_opted_in"
  | "model_opted_out"
  | "number_range_help"
  | "driver_profile"
  | "edit_driver_profile"
  | "step_review_title"
  | "step_review_help"
  | "samples_word";

const translations: Record<LanguageMode, Partial<Record<TranslationKey, string>>> = {
  en: {
    home: "Home",
    drivers: "Drivers",
    driver_record: "Driver record",
    workspace: "Workspace",
    app_tagline: "Live trip intelligence, AI scoring, and driver review in one place.",
    active_trip: "Active Trip",
    trip_results: "Trip Results",
    trip_history: "Trip History",
    trip_details: "Trip details",
    download_trip_data: "Download trip GPS and sensor data",
    download_failed: "Download failed",
    data_exports: "Data exports",
    app_backup_title: "Full application data backup",
    download_app_backup: "Download app backup",
    app_backup_help: "CSV tables include personal and location data; store the archive securely. Passwords and authentication secrets are excluded.",
    review_dashboard: "Review Dashboard",
    settings: "Settings",
    loading_app: "Loading app...",
    signed_in_as: "Signed in as",
    driver_account: "Driver account",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    language: "Language",
    connection: "Connection",
    connection_saved: "Connection settings saved.",
    account: "Account",
    english: "English",
    amharic: "Amharic",
    oromo: "Afaan Oromoo",
    sign_out: "Sign out",
    safe_driving: "DrivePulse",
    sign_in_start: "DrivePulse access and trip control",
    auth_intro: "Monitor live trips, review driving safety, and keep the field team aligned from one calm, premium workspace.",
    login: "Login",
    register: "Register",
    email: "Email",
    password: "Password",
    driver_email_placeholder: "driver@example.com",
    password_placeholder: "At least 8 characters",
    login_to_app: "Login to app",
    register_continue: "Register and continue",
    backend_status: "Backend status",
    backend_hidden: "Backend URL is configured from environment and hidden from the app UI.",
    current_backend: "Current backend",
    drive_overview: "Drive overview",
    dashboard_intro: "Live trip status, latest scoring, and generated events without the old preview clutter.",
    today_score: "Today score",
    today_summary: "Today's Summary",
    avg_score: "Avg Score",
    avg_confidence: "Avg Confidence",
    trips_analyzed: "Trips Analyzed",
    open_live_trip: "Open live trip",
    finalize_workflow: "Finalize workflow",
    start_monitoring: "Start monitoring",
    risk: "Risk",
    confidence: "Confidence",
    events: "Events",
    trip_lifecycle: "Trip lifecycle",
    active_trip_monitor: "Active trip monitor",
    trip_in_progress: "Trip in progress",
    ready_to_finalize: "Ready to finalize",
    no_active_trip: "No active trip",
    elapsed_time: "Elapsed time",
    ended_at: "Ended at",
    samples_uploaded: "Samples uploaded",
    samples_queued: "Samples queued",
    sync_status: "Sync status",
    live: "Live",
    paused: "Paused",
    idle: "Idle",
    current_upload_health: "Current upload health",
    last_sensor_batch: "Last sensor batch uploaded {time}.",
    trip_ready_processing: "This trip has ended and is ready for final processing.",
    start_trip_prompt: "Start a trip to begin tracking.",
    open_trip: "Open trip",
    end_trip: "End trip",
    open_active_trip_page: "Open active trip page",
    start_trip: "Start trip",
    previous_finalized_trip: "Previous finalized trip",
    trip_result: "Trip result",
    open_results: "Open results",
    no_finalized_trip: "No finalized trip yet",
    finalize_trip_help: "Finalize a trip to see score, risk, confidence, reasons, and events here.",
    top_reasons: "Top reasons",
    recent_trips: "Recent trips",
    no_finalized_trips_yet: "No finalized trips yet",
    finalized_trips_history_help: "Finalized trips will show up here and open into a details page.",
    generated_events: "Generated events",
    latest_event_summary: "Latest event summary",
    generated_events_empty: "Generated events appear here after a trip is finalized.",
    results_page_empty: "Finalize a trip and the backend will populate this page with score, risk, confidence, reasons, and generated events.",
    probability: "Probability",
    processed: "Processed",
    no_reasons_yet: "No finalized trip reasons yet.",
    events_empty_after_finalize: "Event cards will appear here after a trip is finalized.",
    results_quick_read: "A quick read",
    results_steady_title: "A steady drive",
    results_mixed_title: "Room to grow",
    results_attention_title: "A few moments need attention",
    results_no_score_title: "Your score will appear here",
    results_steady_help: "Your score suggests a smooth trip. Keep building on these habits.",
    results_mixed_help: "A few driving moments lowered your score. Small adjustments can help next trip.",
    results_attention_help: "Some driving moments need extra care. Review the signals below and take your time next trip.",
    results_no_score_help: "Finish processing a trip to see a clear, useful summary of your driving.",
    results_score_scale: "Higher scores mean safer trips.",
    results_signals_count: "{count} driving signals",
    results_one_signal: "1 driving signal",
    results_no_signals: "No notable driving signals were detected on this trip.",
    score_out_of_100: "out of 100",
    score_learn_more: "Learn how scores work",
    score_learn_more_title: "How your score works",
    score_learn_more_intro: "Your trip score summarizes the safety signals recorded during this trip. It is a guide to help you reflect—not a judgment of you.",
    score_learn_more_scale_title: "A simple 0–100 scale",
    score_learn_more_scale_body: "Higher scores generally indicate safer driving patterns in the data we captured.",
    score_learn_more_signals_title: "What can affect it?",
    score_learn_more_signals_body: "Patterns detected from GPS and motion data can influence the result. Check this trip's reasons and signals to understand what stood out.",
    score_learn_more_feedback_title: "Doesn't feel right?",
    score_learn_more_feedback_body: "Tell us what seems wrong. Your feedback is attached to this trip for an admin to review.",
    score_feedback_not_satisfied: "Not satisfied with this score?",
    score_feedback_button: "Share feedback",
    score_feedback_title: "Help us understand",
    score_feedback_intro: "Your note will be attached to this trip and shared with the admin team.",
    score_feedback_category: "What doesn't feel right?",
    score_feedback_score_inaccurate: "The score doesn't reflect my trip",
    score_feedback_event_inaccurate: "A driving signal looks incorrect",
    score_feedback_missing_context: "Important context is missing",
    score_feedback_other: "Something else",
    score_feedback_notes: "Add a note (optional)",
    score_feedback_placeholder: "Tell us a little more about your trip",
    score_feedback_send: "Send feedback",
    score_feedback_sent: "Thanks. Your feedback has been sent to the admin team for review.",
    score_feedback_error: "We couldn't send your feedback. Please try again.",
    results_show_reasons: "Why this score?",
    results_hide_reasons: "Hide score details",
    results_show_events: "See driving signals",
    results_hide_events: "Hide driving signals",
    admin_review_context: "Review context",
    admin_review_context_help: "Compare the model result with the human review and see which versions produced it.",
    admin_review_differs: "Human review differs from model",
    admin_review_agrees: "Human review aligns with model",
    admin_review_pending: "Awaiting human review",
    admin_model_version: "Model version",
    admin_feature_version: "Feature version",
    admin_reviewed_label: "Human review",
    driver_score_feedback: "Driver score feedback",
    choose_trip_details: "Choose a finalized trip from history to open its full detail view.",
    back_to_history: "Back to history",
    reasons: "Reasons",
    no_reasons_for_trip: "No reasons generated for this trip.",
    no_events_for_trip: "No generated events for this trip.",
    backend_settings: "Backend settings",
    backend_hidden_settings: "The backend URL is now read from environment so users cannot change it inside the app.",
    connected_health: "Connected health",
    refresh_data: "Refresh data",
    session_theme: "Session and theme",
    session_theme_help: "Use this page to switch theme and sign out of the current account.",
    finalized_trip_review: "Finalized trip review",
    items_need_review: "{count} items need review",
    review_empty: "Finalize a few trips first and they will appear here for review.",
    admin_ops: "Admin ops",
    driver_safety_command: "Driver safety command",
    admin_dashboard_intro: "Review fleet risk, spot the strongest drivers, and jump straight into the trips that need human attention.",
    trips_tracked: "Trips tracked",
    need_review: "Need review",
    average_score: "Average score",
    average_confidence: "Average confidence",
    trips_word: "trips",
    high_risk: "high risk",
    best_driver: "Best driver",
    top_performer: "Top performer",
    open_latest_trip: "Open latest trip",
    top_performer_help: "Top performer appears after a driver has at least 5 finalized trips.",
    drivers_to_watch: "Drivers to watch",
    attention_queue: "Attention queue",
    open_review: "Open review",
    pending_reviews_high_risk: "{pending} pending reviews, {highRisk} high-risk trips",
    no_watchlist_pressure: "No watchlist pressure yet.",
    risk_mix: "Risk mix",
    fleet_risk_breakdown: "Fleet risk breakdown",
    score_distribution: "Score distribution",
    trips_by_score_band: "Trips by score band",
    recent_activity: "Recent activity",
    trips_that_just_landed: "Trips that just landed",
    waiting: "{count} waiting",
    driver_directory: "Driver directory",
    manage_fleet_access: "Manage fleet access",
    driver_directory_intro: "Open any driver record to inspect their trips, rotate credentials, or remove access.",
    all_drivers: "All drivers",
    active_accounts: "{count} active accounts",
    search_drivers: "Search drivers",
    search_driver_placeholder: "Search by email",
    drivers_matching: "{count} drivers matching",
    trips_recorded: "{count} trips recorded",
    last_trip: "Last trip: {time}",
    no_driver_accounts: "No driver accounts have been created yet.",
    no_drivers_match_search: "No drivers match your search.",
    edit_credentials: "Edit credentials",
    new_password: "New password",
    leave_blank_keep_password: "Leave blank to keep current password",
    cancel: "Cancel",
    save: "Save",
    delete: "Delete",
    delete_driver: "Delete driver",
    delete_driver_confirm: "Delete {email} and all their trips? This cannot be undone.",
    driver_deleted_title: "Driver deleted",
    driver_deleted_message: "The driver account and its trip data were deleted.",
    selected_trip: "Selected trip",
    trip_review_detail: "Trip review detail",
    trip_id: "Trip ID",
    predicted_label: "Predicted label",
    rule_score: "Rule score",
    model_influence: "Model influence",
    review_notes: "Review notes",
    review_notes_placeholder: "Add your review rationale",
    mark_safe: "Mark safe",
    mark_risky: "Mark risky",
    clear_label: "Clear label",
    clear_input: "Clear text",
    events_label: "Events",
    no_events: "No events",
    all_trips_history: "All trips history",
    latest_finalized_trip: "Latest finalized trip",
    post_analysis_summary: "Post-analysis summary",
    trip_ended: "Trip ended",
    trip_driver: "Driver",
    trip_vehicle: "Vehicle",
    started: "Started",
    ended: "Ended",
    finalize_trip: "Finalize trip",
    finalize_again: "Finalize again",
    open_trip_results: "Open trip results",
    no_active_trip_prompt: "No active trip right now. Start a trip to begin tracking.",
    location_access_intro: "Allow location while using the app so your trip can include a route. Phone motion sensors do not need a separate permission.",
    location_access_denied: "Location access is off. Enable it in app settings to record a trip route.",
    allow_location: "Allow location",
    open_app_settings: "Open app settings",
    park_before_controls: "For safety, set up your trip before driving and use controls only when parked.",
    score_scale_explanation: "Scores range from 0 to 100; higher scores indicate safer trips. The reasons below summarize signals that contributed to this result.",
    show_location: "Show location",
    hide_location: "Hide location",
    confirm_password: "Confirm password",
    error_title: "Something went wrong",
    input_error_title: "Check your details",
    invalid_credentials_error: "The email or password is incorrect.",
    email_invalid: "Enter a valid email address to continue.",
    password_required: "Enter your password to continue.",
    password_length_help: "Use 8–72 characters.",
    password_mismatch: "Those passwords do not match yet.",
    driver_signup_help: "Create a driver account. Fleet administrator access is assigned by your organization.",
    driver_first_trip_next: "Next: choose your vehicle, then allow location access before your first trip.",
    admin_access_help: "Need access? Ask your fleet administrator to create or enable your account.",
    create_driver_account: "Start with one account.",
    more: "More",
    pause: "Pause",
    play: "Play",
    sync_sensor_batch: "Sync sensor batch",
    uploading_live_samples: "Collecting live samples",
    samples_waiting_sync: "{count} samples waiting to sync",
    last_synced_time: "Last synced {time}",
    edit: "Edit",
    overall_score: "Overall score",
    scored_trips: "Scored trips",
    high_risk_trips: "High-risk trips",
    last_trip_label: "Last trip",
    improvement_tracking: "Improvement tracking",
    driver_trend_graph: "Driver trend graph",
    weekly: "Weekly",
    monthly: "Monthly",
    maximize_graph: "Maximize graph",
    trend_chart_hint: "Switch between weekly and monthly views. Expand the graph when you want more room to inspect the trend.",
    current_avg: "Current avg",
    previous_avg: "Previous avg",
    trips_in_period: "Trips in period",
    weekly_trend: "Weekly trend",
    monthly_trend: "Monthly trend",
    last_8_weeks: "Last 8 weeks",
    last_6_months: "Last 6 months",
    average_safety_score: "Average safety score",
    trips_in_each_period: "Trips in each period",
    all_driver_trips: "All driver trips",
    back_to_drivers: "Back to drivers",
    started_time: "Started {time}",
    finished_time: "Finished {time}",
    score_badge: "Score {score}",
    no_scored_trips_for_driver: "This driver has no scored trips yet.",
    expanded_analysis: "Expanded analysis",
    weekly_graph: "Weekly graph",
    monthly_graph: "Monthly graph",
    close: "Close",
    choose_driver_from_directory: "Choose a driver from the directory to manage their account.",
    live_alerts: "Live alerts",
    alert_hard_brake: "Hard braking detected",
    alert_emergency_brake: "Emergency braking detected",
    alert_hard_accel: "Harsh acceleration detected",
    alert_aggressive_turn: "Aggressive turn detected",
    alert_overspeed: "Overspeeding detected",
    alert_severe_overspeed: "Severe overspeeding detected",
    alert_unstable_motion: "Unstable motion / rough road",
    glance_mode: "Glance",
    details_mode: "Details",
    current_speed: "Current speed",
    live_score: "Live score",
    live_telemetry: "Live telemetry",
    live_route: "Live route",
    event_timeline: "Event timeline",
    weather: "Weather",
    data_source: "Data source",
    device_sensor_data: "Device GPS + motion sensors",
    last_sample: "Last sample",
    weather_provider: "Source: {source}",
    weather_at_latest_location: "For latest trip location",
    weather_at_trip_start: "For trip start location",
    weather_observed_at: "Weather time",
    forecast: "Forecast",
    acceleration: "Acceleration",
    location: "Location",
    no_gps_fix: "Waiting for GPS fix",
    stale_weather: "Weather may be slightly outdated",
    queue_capped: "{dropped} oldest samples dropped — queue is full",
    offline_queued: "{count} saved offline",
    map_and_route: "Map & route",
    open_full_map: "Open full map",
    gps_points: "GPS points",
    average_speed: "Average speed",
    provisional_score: "Provisional — updates live, final score at end",
    event_counters: "Event counters",
    trip_stats: "Trip stats",
    distance_km: "Distance",
    no_events_yet: "No events detected yet",
    live_fleet: "Live fleet",
    active_now: "active now",
    no_active_fleet_trips: "No drivers on the road right now",
    connection_live: "Live",
    connection_stale: "Stale",
    connection_disconnected: "Disconnected",
    fleet_alerts: "Fleet alerts",
    alert_accident: "Possible accident detected",
    accident_confidence: "Confidence {percent}",
    phone_handling_warning: "Keep your phone down while driving",
    phone_handling_hint: "Phone motion can look like risky driving and lower your score.",
    vehicle_setup: "Vehicle setup",
    vehicle_setup_help: "Tell us what you drive so detection is tuned to your vehicle.",
    vehicle_category: "Vehicle category",
    vehicle_type: "Make & model",
    vehicle_type_placeholder: "e.g. Toyota Corolla (optional)",
    size_class: "Size class",
    compact: "Compact",
    midsize: "Midsize",
    large: "Large",
    drive_type: "Drive type",
    fwd: "FWD",
    rwd: "RWD",
    awd: "AWD",
    four_wd: "4WD",
    save_vehicle: "Save vehicle",
    edit_vehicle: "Edit vehicle",
    vehicle_updated: "Vehicle updated",
    your_vehicle: "Your vehicle",
    detection_tuning: "Detection tuning",
    detection_tuning_help: "Heavier vehicles trigger braking and turning alerts sooner, and tolerate more road bounce.",
    vehicle_mass: "Mass",
    step_of: "Step {current} of {total}",
    back: "Back",
    next: "Next",
    finish: "Finish",
    transmission: "Transmission",
    auto: "Automatic",
    manual: "Manual",
    phone_placement: "Where do you keep your phone?",
    mount_dashboard: "Dashboard mount",
    cupholder: "Cupholder",
    pocket: "Pocket",
    lap: "Lap",
    phone_placement_help: "A mounted phone barely moves — this tunes when we warn you about handling it.",
    load_level: "Typical load",
    load_light: "Light",
    load_normal: "Normal",
    load_heavy: "Heavy",
    load_level_help: "A heavy load lengthens braking distance, so thresholds adjust.",
    road_context: "Where do you mostly drive?",
    city: "City",
    highway: "Highway",
    mixed: "Mixed",
    road_context_help: "Sets speed expectations for overspeed detection.",
    step_vehicle_title: "Your vehicle",
    step_vehicle_help: "Category, make and size set the mass that drives every detection threshold.",
    step_drivetrain_title: "Drivetrain",
    step_drivetrain_help: "Drive type and transmission refine acceleration and braking expectations.",
    step_context_title: "Driving context",
    step_context_help: "Phone placement, load and roads let the model read your trips correctly.",
    step_experience_title: "Your driving experience",
    step_experience_help: "A few optional details help us compare driving patterns fairly. No license number or date of birth is requested.",
    step_routine_title: "Your usual driving",
    step_routine_help: "Tell us what a typical week looks like. Estimates are fine, and every answer is optional.",
    step_sensing_title: "Road and phone setup",
    step_sensing_help: "These details help interpret motion signals and braking context.",
    licensed_years: "Years licensed to drive",
    driving_days_per_week: "Driving days in a typical week",
    weekly_driving_hours: "Driving hours in a typical week",
    primary_driving_use: "Main reason you drive",
    use_personal: "Personal",
    use_commute: "Commute",
    use_delivery: "Delivery",
    use_passenger_service: "Passenger service",
    use_freight: "Freight",
    use_public_service: "Public service",
    use_other: "Other",
    typical_time_of_day: "When do you usually drive?",
    daytime: "Mostly daytime",
    nighttime: "Mostly night",
    road_surface: "Road surfaces you use most",
    surface_paved: "Mostly paved",
    surface_mixed: "Mixed surfaces",
    surface_unpaved: "Mostly unpaved",
    safety_training: "Have you completed formal driver safety training?",
    training_yes: "Yes",
    training_no: "No",
    model_data_choice: "Your data choice",
    model_data_choice_help: "Trip data is used to provide your trip history and safety results. You can separately choose whether trip data without your account details may support future model improvement.",
    model_improvement_opt_in: "Allow trip data without my account details to support future model improvement",
    model_improvement_help: "Optional. This does not affect your trip scores. You can change this choice later in your driver profile.",
    profile_data_note: "We don’t ask for your exact birth date, home address, phone number, or license number. Your location is collected only during an active trip for route and driving analysis.",
    model_opted_in: "Opted in to future model improvement",
    model_opted_out: "Not opted in to future model improvement",
    number_range_help: "Use a number in the range shown, or leave this blank.",
    driver_profile: "Driver profile",
    edit_driver_profile: "Review or edit profile",
    step_review_title: "Review",
    step_review_help: "This is what tunes your detection. You can change it anytime in Settings.",
    samples_word: "samples",
  },
  am: {
    home: "መነሻ",
    active_trip: "ንቁ ጉዞ",
    trip_results: "የጉዞ ውጤቶች",
    trip_history: "የጉዞ ታሪክ",
    trip_details: "የጉዞ ዝርዝር",
    download_trip_data: "የጉዞ GPS እና ሴንሰር ውሂብ አውርድ",
    download_failed: "ማውረድ አልተሳካም",
    data_exports: "የውሂብ ማውጫዎች",
    app_backup_title: "የመተግበሪያ ውሂብ ሙሉ ቅጂ",
    download_app_backup: "የመተግበሪያ ቅጂ አውርድ",
    app_backup_help: "የCSV ሰንጠረዦች የግል እና የአካባቢ ውሂብ ይይዛሉ፤ ፋይሉን በደህና ያስቀምጡ። የይለፍ ቃል እና የማረጋገጫ ሚስጥሮች አይካተቱም።",
    review_dashboard: "የግምገማ ሰሌዳ",
    settings: "ቅንብሮች",
    loading_app: "መተግበሪያው በመጫን ላይ...",
    signed_in_as: "የገባው ተጠቃሚ",
    driver_account: "የአሽከርካሪ መለያ",
    theme: "ገጽታ",
    light: "ብርሃን",
    dark: "ጨለማ",
    language: "ቋንቋ",
    connection: "ግንኙነት",
    connection_saved: "የግንኙነት ቅንብሮች ተቀምጠዋል።",
    account: "መለያ",
    english: "እንግሊዝኛ",
    amharic: "አማርኛ",
    oromo: "አፋን ኦሮሞ",
    sign_out: "ውጣ",
    safe_driving: "DrivePulse",
    sign_in_start: "ግባ እና መንዳት ጀምር",
    auth_intro: "ገጽታህን ምረጥ፣ ከጀርባ አገልግሎቱ ጋር ተገናኝ፣ ከዚያም ግባ ወይም ተመዝገብ እና ጉዞዎችን ጀምር።",
    login: "ግባ",
    register: "ተመዝገብ",
    email: "ኢሜይል",
    password: "የይለፍ ቃል",
    driver_email_placeholder: "driver@example.com",
    password_placeholder: "ቢያንስ 8 ፊደላት",
    login_to_app: "ወደ መተግበሪያው ግባ",
    register_continue: "ተመዝገብ እና ቀጥል",
    backend_status: "የጀርባ ሁኔታ",
    backend_hidden: "የጀርባ አድራሻው በአካባቢ ቅንብር ተዘጋጅቶ ከመተግበሪያው ተሰውሯል።",
    current_backend: "አሁን ያለው ጀርባ",
    drive_overview: "የመንዳት እይታ",
    dashboard_intro: "የቀጥታ ጉዞ ሁኔታ፣ የቅርብ ጊዜ ውጤት እና የተፈጠሩ ክስተቶች በአንድ ቦታ።",
    today_score: "የዛሬ ነጥብ",
    today_summary: "የዛሬ ማጠቃለያ",
    avg_score: "አማካይ ነጥብ",
    avg_confidence: "አማካይ እምነት",
    trips_analyzed: "የተመረመሩ ጉዞዎች",
    open_live_trip: "ቀጥታ ጉዞ ክፈት",
    finalize_workflow: "ሂደትን ጨርስ",
    start_monitoring: "ክትትል ጀምር",
    risk: "አደጋ",
    confidence: "እምነት",
    events: "ክስተቶች",
    trip_lifecycle: "የጉዞ ሂደት",
    active_trip_monitor: "የንቁ ጉዞ ክትትል",
    trip_in_progress: "ጉዞ በሂደት ላይ ነው",
    ready_to_finalize: "ለመጨረስ ዝግጁ",
    no_active_trip: "ንቁ ጉዞ የለም",
    elapsed_time: "ያለፈ ጊዜ",
    ended_at: "ያበቃበት ጊዜ",
    samples_uploaded: "የተላኩ ሳምፕሎች",
    sync_status: "የማመሳሰል ሁኔታ",
    live: "ቀጥታ",
    paused: "ቆመ",
    idle: "አልተጀመረም",
    current_upload_health: "የማስገባት ሁኔታ",
    last_sensor_batch: "የመጨረሻው የሴንሰር ቡድን {time} ተልኳል።",
    trip_ready_processing: "ይህ ጉዞ ተጠናቋል እና ለመጨረሻ ሂደት ዝግጁ ነው።",
    start_trip_prompt: "መከታተል ለመጀመር ጉዞ ጀምር።",
    open_trip: "ጉዞ ክፈት",
    end_trip: "ጉዞ ጨርስ",
    open_active_trip_page: "የንቁ ጉዞ ገጽ ክፈት",
    start_trip: "ጉዞ ጀምር",
    previous_finalized_trip: "የቀድሞ የተጠናቀቀ ጉዞ",
    trip_result: "የጉዞ ውጤት",
    open_results: "ውጤቶችን ክፈት",
    no_finalized_trip: "ገና የተጠናቀቀ ጉዞ የለም",
    finalize_trip_help: "ነጥብ፣ አደጋ፣ እምነት፣ ምክንያቶች እና ክስተቶች እዚህ ለማየት ጉዞን ጨርስ።",
    top_reasons: "ዋና ምክንያቶች",
    recent_trips: "የቅርብ ጊዜ ጉዞዎች",
    no_finalized_trips_yet: "ገና የተጠናቀቁ ጉዞዎች የሉም",
    finalized_trips_history_help: "የተጠናቀቁ ጉዞዎች እዚህ ይታያሉ እና ወደ ዝርዝር ገጽ ይከፈታሉ።",
    generated_events: "የተፈጠሩ ክስተቶች",
    latest_event_summary: "የቅርብ ጊዜ የክስተት ማጠቃለያ",
    generated_events_empty: "ጉዞ ከተጠናቀቀ በኋላ ክስተቶች እዚህ ይታያሉ።",
    results_page_empty: "ጉዞ ከጨረስክ በኋላ ነጥብ፣ አደጋ፣ እምነት፣ ምክንያቶች እና ክስተቶች እዚህ ይመጣሉ።",
    probability: "እድል",
    processed: "የተሰራበት",
    no_reasons_yet: "ገና ምክንያቶች የሉም።",
    events_empty_after_finalize: "ጉዞ ከተጠናቀቀ በኋላ ክስተት ካርዶች እዚህ ይታያሉ።",
    results_quick_read: "አጭር ማጠቃለያ",
    results_steady_title: "የተረጋጋ ጉዞ",
    results_mixed_title: "ለማሻሻል እድል አለ",
    results_attention_title: "ጥቂት ጊዜያት ተጨማሪ ጥንቃቄ ይፈልጋሉ",
    results_no_score_title: "ነጥብዎ እዚህ ይታያል",
    results_steady_help: "ነጥቡ ለስላሳ ጉዞ እንዳደረጉ ያመለክታል። ጥሩ ልምዶችዎን ይቀጥሉ።",
    results_mixed_help: "ጥቂት የአሽከርካሪነት ሁኔታዎች ነጥብዎን ቀንሰዋል። ትንሽ ማስተካከያ በሚቀጥለው ጉዞ ይረዳል።",
    results_attention_help: "አንዳንድ የአሽከርካሪነት ሁኔታዎች ተጨማሪ ጥንቃቄ ይፈልጋሉ። ምልክቶቹን ይመልከቱና በሚቀጥለው ጉዞ ጊዜ ይውሰዱ።",
    results_no_score_help: "ጉዞውን ካጠናቀቁ በኋላ ግልጽ የአሽከርካሪነት ማጠቃለያ ይመልከቱ።",
    results_score_scale: "ከፍተኛ ነጥብ የበለጠ ደህንነት ያለው ጉዞ ማለት ነው።",
    results_signals_count: "{count} የአሽከርካሪነት ምልክቶች",
    results_one_signal: "1 የአሽከርካሪነት ምልክት",
    results_no_signals: "በዚህ ጉዞ ላይ ጉልህ የአሽከርካሪነት ምልክቶች አልተገኙም።",
    score_out_of_100: "ከ100",
    score_learn_more: "ነጥቡ እንዴት እንደሚሰራ ይወቁ",
    score_learn_more_title: "ነጥብዎ እንዴት ይሰራል?",
    score_learn_more_intro: "የጉዞ ነጥብዎ በዚህ ጉዞ የተመዘገቡ የደህንነት ምልክቶችን ያጠቃልላል። ለማሰብ የሚረዳ መመሪያ ነው፤ የግል ፍርድ አይደለም።",
    score_learn_more_scale_title: "ቀላል ከ0–100 መለኪያ",
    score_learn_more_scale_body: "ከፍተኛ ነጥብ በተመዘገበው መረጃ የበለጠ ደህንነት ያለው አሽከርካሪነት ማለት ነው።",
    score_learn_more_signals_title: "ምን ሊያሳድርበት ይችላል?",
    score_learn_more_signals_body: "ከGPS እና ከእንቅስቃሴ መረጃ የተገኙ ሁኔታዎች ውጤቱን ሊቀይሩ ይችላሉ። ምን እንደታየ ለማወቅ ምክንያቶቹን እና ምልክቶቹን ይመልከቱ።",
    score_learn_more_feedback_title: "ውጤቱ ትክክል አይመስልም?",
    score_learn_more_feedback_body: "ችግሩን ይንገሩን። አስተያየትዎ ለአስተዳዳሪ ግምገማ ከዚህ ጉዞ ጋር ይቀመጣል።",
    score_feedback_not_satisfied: "በዚህ ነጥብ አልረኩም?",
    score_feedback_button: "አስተያየት ላክ",
    score_feedback_title: "እንድንረዳ ይርዱን",
    score_feedback_intro: "አስተያየብዎ ከዚህ ጉዞ ጋር ተያይዞ ለአስተዳዳሪዎች ይታያል።",
    score_feedback_category: "ምን ትክክል አይመስልም?",
    score_feedback_score_inaccurate: "ነጥቡ የጉዞዬን ሁኔታ አያሳይም",
    score_feedback_event_inaccurate: "አንድ የአሽከርካሪነት ምልክት ስህተት ይመስላል",
    score_feedback_missing_context: "አስፈላጊ ሁኔታ ተዘንግቷል",
    score_feedback_other: "ሌላ ነገር",
    score_feedback_notes: "ማስታወሻ ያክሉ (አማራጭ)",
    score_feedback_placeholder: "ስለ ጉዞዎ ትንሽ ይንገሩን",
    score_feedback_send: "አስተያየት ላክ",
    score_feedback_sent: "እናመሰግናለን። አስተያየትዎ ለአስተዳዳሪ ግምገማ ተልኳል።",
    score_feedback_error: "አስተያየቱን መላክ አልተቻለም። እንደገና ይሞክሩ።",
    results_show_reasons: "ይህን ነጥብ ምን አስከተለው?",
    results_hide_reasons: "ዝርዝሩን ደብቅ",
    results_show_events: "የአሽከርካሪነት ምልክቶችን አሳይ",
    results_hide_events: "ምልክቶቹን ደብቅ",
    admin_review_context: "የግምገማ አውድ",
    admin_review_context_help: "የስርዓቱን ውጤት ከሰው ግምገማ ጋር ያነጻጽሩ።",
    admin_review_differs: "የሰው ግምገማ ከስርዓቱ ይለያል",
    admin_review_agrees: "የሰው ግምገማ ከስርዓቱ ጋር ይስማማል",
    admin_review_pending: "የሰው ግምገማ በመጠባበቅ ላይ",
    admin_model_version: "የሞዴል ስሪት",
    admin_feature_version: "የባህሪ ስሪት",
    admin_reviewed_label: "የሰው ግምገማ",
    driver_score_feedback: "የአሽከርካሪ ነጥብ አስተያየት",
    choose_trip_details: "የተጠናቀቀ ጉዞ ከታሪኩ ላይ ምረጥ እና ዝርዝሩን ክፈት።",
    back_to_history: "ወደ ታሪክ ተመለስ",
    reasons: "ምክንያቶች",
    no_reasons_for_trip: "ለዚህ ጉዞ ምክንያቶች አልተፈጠሩም።",
    no_events_for_trip: "ለዚህ ጉዞ ክስተቶች የሉም።",
    backend_settings: "የጀርባ ቅንብሮች",
    backend_hidden_settings: "የጀርባ አድራሻው ከአካባቢ ቅንብር ይነበባል እና ተጠቃሚዎች በመተግበሪያው ውስጥ መቀየር አይችሉም።",
    connected_health: "የግንኙነት ሁኔታ",
    refresh_data: "ውሂብ አድስ",
    session_theme: "ክፍለ ጊዜ እና ገጽታ",
    session_theme_help: "በዚህ ገጽ ገጽታን ቀይር እና ከመለያህ ውጣ።",
    finalized_trip_review: "የተጠናቀቀ ጉዞ ግምገማ",
    items_need_review: "{count} ንጥሎች ግምገማ ይፈልጋሉ",
    review_empty: "በፊት ጥቂት ጉዞዎችን ጨርስ እና እዚህ ይታያሉ።",
    selected_trip: "የተመረጠ ጉዞ",
    trip_review_detail: "የጉዞ ግምገማ ዝርዝር",
    trip_id: "የጉዞ መለያ",
    predicted_label: "የተገመተ ምልክት",
    rule_score: "የደንብ ነጥብ",
    model_influence: "የሞዴል ተጽዕኖ",
    review_notes: "የግምገማ ማስታወሻ",
    review_notes_placeholder: "የግምገማህን ምክንያት ጨምር",
    mark_safe: "ደህንነተኛ አድርግ",
    mark_risky: "አደገኛ አድርግ",
    clear_label: "ምልክት አጥፋ",
    clear_input: "ጽሑፍ አጥፋ",
    events_label: "ክስተቶች",
    no_events: "ክስተት የለም",
    all_trips_history: "ሁሉም የጉዞ ታሪክ",
    latest_finalized_trip: "የቅርብ ጊዜ የተጠናቀቀ ጉዞ",
    post_analysis_summary: "ከሂደት በኋላ ማጠቃለያ",
    trip_ended: "ጉዞ ተጠናቋል",
    trip_driver: "አሽከርካሪ",
    trip_vehicle: "ተሽከርካሪ",
    started: "የጀመረበት",
    ended: "የተጠናቀቀበት",
    finalize_trip: "ጉዞ ጨርስ",
    finalize_again: "እንደገና ጨርስ",
    open_trip_results: "የጉዞ ውጤቶችን ክፈት",
    no_active_trip_prompt: "አሁን ንቁ ጉዞ የለም። መከታተል ለመጀመር ጉዞ ጀምር።",
    location_access_intro: "የጉዞ መንገድዎን ለመመዝገብ መተግበሪያውን በሚጠቀሙበት ጊዜ የአካባቢ ፈቃድ ይስጡ። የስልክ እንቅስቃሴ ዳሳሾች የተለየ ፈቃድ አይፈልጉም።",
    location_access_denied: "የአካባቢ ፈቃድ ጠፍቷል። የጉዞ መንገድ ለመመዝገብ በመተግበሪያ ቅንብሮች ያብሩት።",
    allow_location: "የአካባቢ ፈቃድ ስጥ",
    open_app_settings: "የመተግበሪያ ቅንብሮችን ክፈት",
    park_before_controls: "ለደህንነት፣ ከመንዳትዎ በፊት ጉዞዎን ያዘጋጁ እና በቆሙ ጊዜ ብቻ መቆጣጠሪያዎችን ይጠቀሙ።",
    score_scale_explanation: "ውጤቶች ከ0 እስከ 100 ናቸው፤ ከፍተኛ ውጤት ደህንነቱ የተሻለ ጉዞ ያመለክታል። ከታች ያሉት ምክንያቶች ለውጤቱ የተጠቀሙ ምልክቶችን ያጠቃልላሉ።",
    show_location: "አካባቢን አሳይ",
    hide_location: "አካባቢን ደብቅ",
    confirm_password: "የይለፍ ቃል ያረጋግጡ",
    error_title: "ችግር ተፈጥሯል",
    input_error_title: "ያስገቡትን መረጃ ያረጋግጡ",
    invalid_credentials_error: "ኢሜይሉ ወይም የይለፍ ቃሉ ትክክል አይደለም።",
    email_invalid: "ለመቀጠል ትክክለኛ ኢሜይል ያስገቡ።",
    password_required: "ለመቀጠል የይለፍ ቃልዎን ያስገቡ።",
    password_length_help: "ከ8 እስከ 72 ቁምፊዎችን ይጠቀሙ።",
    password_mismatch: "የይለፍ ቃሎቹ አይዛመዱም።",
    driver_signup_help: "የአሽከርካሪ መለያ ይፍጠሩ። የፍሊት አስተዳዳሪ መዳረሻ በድርጅትዎ ይሰጣል።",
    driver_first_trip_next: "ቀጣይ፦ ተሽከርካሪዎን ይምረጡ፣ ከዚያም ከመጀመሪያው ጉዞዎ በፊት የአካባቢ ፈቃድ ይስጡ።",
    admin_access_help: "መዳረሻ ይፈልጋሉ? የፍሊት አስተዳዳሪዎ መለያዎን እንዲፈጥር ወይም እንዲያነቃ ይጠይቁ።",
    create_driver_account: "በአንድ መለያ ይጀምሩ።",
    more: "ተጨማሪ",
    pause: "ለአፍታ አቁም",
    play: "አጫውት",
    sync_sensor_batch: "የሴንሰር ቡድን አመሳስል",
    drivers: "አሽከርካሪዎች",
    driver_record: "የአሽከርካሪ መዝገብ",
    workspace: "የስራ ቦታ",
    app_tagline: "የቀጥታ ጉዞ መረጃ፣ AI ውጤት እና የአሽከርካሪ ግምገማ በአንድ ቦታ።",
    samples_queued: "የተደረደሩ ሳምፕሎች",
    admin_ops: "የአስተዳዳሪ ስራዎች",
    driver_safety_command: "የአሽከርካሪ ደህንነት ማዕከል",
    admin_dashboard_intro: "የመርከብ አደጋን ይገምግሙ፣ ጠንካራ አሽከርካሪዎችን ያግኙ፣ እና የሰው ትኩረት የሚፈልጉ ጉዞዎችን በቀጥታ ይክፈቱ።",
    trips_tracked: "የተከታተሉ ጉዞዎች",
    need_review: "ግምገማ ያስፈልጋቸዋል",
    average_score: "አማካይ ነጥብ",
    average_confidence: "አማካይ እምነት",
    trips_word: "ጉዞዎች",
    high_risk: "ከፍተኛ አደጋ",
    best_driver: "ምርጥ አሽከርካሪ",
    top_performer: "ከፍተኛ አፈጻጸም",
    open_latest_trip: "የመጨረሻ ጉዞ ክፈት",
    top_performer_help: "ከፍተኛ አፈጻጸም የሚታየው አሽከርካሪ ቢያንስ 5 የተጠናቀቁ ጉዞዎች ሲኖሩት ነው።",
    drivers_to_watch: "መከታተል ያለባቸው አሽከርካሪዎች",
    attention_queue: "የትኩረት ወረፋ",
    open_review: "ግምገማ ክፈት",
    pending_reviews_high_risk: "{pending} በመጠባበቅ ላይ ያሉ ግምገማዎች፣ {highRisk} ከፍተኛ አደጋ ጉዞዎች",
    no_watchlist_pressure: "እስካሁን የክትትል ጫና የለም።",
    risk_mix: "የአደጋ ድብልቅ",
    fleet_risk_breakdown: "የመርከብ አደጋ ክፍፍል",
    score_distribution: "የነጥብ ስርጭት",
    trips_by_score_band: "በነጥብ ክልል የተከፋፈሉ ጉዞዎች",
    recent_activity: "የቅርብ ጊዜ እንቅስቃሴ",
    trips_that_just_landed: "አሁን የደረሱ ጉዞዎች",
    waiting: "{count} በመጠባበቅ ላይ",
    driver_directory: "የአሽከርካሪ ማውጫ",
    manage_fleet_access: "የመርከብ መዳረሻን ያስተዳድሩ",
    driver_directory_intro: "የማንኛውንም አሽከርካሪ መዝገብ ይክፈቱ፣ ጉዞዎቻቸውን ይመርምሩ፣ ማስረጃዎችን ያሽከርክሩ፣ ወይም መዳረሻን ያስወግዱ።",
    all_drivers: "ሁሉም አሽከርካሪዎች",
    active_accounts: "{count} ንቁ መለያዎች",
    search_drivers: "አሽከርካሪዎችን ይፈልጉ",
    search_driver_placeholder: "በኢሜይል ይፈልጉ",
    drivers_matching: "{count} የሚዛመዱ አሽከርካሪዎች",
    trips_recorded: "{count} የተመዘገቡ ጉዞዎች",
    last_trip: "የመጨረሻ ጉዞ፡ {time}",
    no_driver_accounts: "እስካሁን የአሽከርካሪ መለያዎች አልተፈጠሩም።",
    no_drivers_match_search: "ከፍለጋህ ጋር የሚዛመድ አሽከርካሪ የለም።",
    edit_credentials: "ማስረጃዎችን አርትዕ",
    new_password: "አዲስ የይለፍ ቃል",
    leave_blank_keep_password: "የአሁኑን የይለፍ ቃል ለማቆየት ባዶ ይተው",
    cancel: "ሰርዝ",
    save: "አስቀምጥ",
    delete: "አጥፋ",
    delete_driver: "አሽከርካሪ ሰርዝ",
    delete_driver_confirm: "{email} እና ሁሉንም ጉዞዎቻቸውን ይሰርዙ? ይህ ሊቀለበስ አይችልም።",
    driver_deleted_title: "አሽከርካሪ ተሰርዟል",
    driver_deleted_message: "የአሽከርካሪው መለያ እና የጉዞ ውሂቡ ተሰርዟል።",
    uploading_live_samples: "የቀጥታ ሳምፕሎች በመሰብሰብ ላይ",
    samples_waiting_sync: "{count} ሳምፕሎች ለማመሳሰል በመጠባበቅ ላይ",
    last_synced_time: "የመጨረሻ ጊዜ የተመሳሰለ {time}",
    edit: "አርትዕ",
    overall_score: "አጠቃላይ ነጥብ",
    scored_trips: "የተመዘገቡ ጉዞዎች",
    high_risk_trips: "ከፍተኛ አደጋ ጉዞዎች",
    last_trip_label: "የመጨረሻ ጉዞ",
    improvement_tracking: "የመሻሻል ክትትል",
    driver_trend_graph: "የአሽከርካሪ አዝማሚያ ግራፍ",
    weekly: "ሳምንታዊ",
    monthly: "ወርሃዊ",
    maximize_graph: "ግራፉን አሳድግ",
    trend_chart_hint: "በሳምንታዊ እና ወርሃዊ እይታዎች መካከል ይቀይሩ። አዝማሚያውን ለመመርመር ተጨማሪ ቦታ ሲፈልጉ ግራፉን ያስፉ።",
    current_avg: "የአሁኑ አማካይ",
    previous_avg: "የቀድሞው አማካይ",
    trips_in_period: "በወቅቱ ጉዞዎች",
    weekly_trend: "ሳምንታዊ አዝማሚያ",
    monthly_trend: "ወርሃዊ አዝማሚያ",
    last_8_weeks: "የመጨረሻ 8 ሳምንታት",
    last_6_months: "የመጨረሻ 6 ወራት",
    average_safety_score: "አማካይ የደህንነት ነጥብ",
    trips_in_each_period: "በእያንዳንዱ ወቅት ጉዞዎች",
    all_driver_trips: "ሁሉም የአሽከርካሪ ጉዞዎች",
    back_to_drivers: "ወደ አሽከርካሪዎች ተመለስ",
    started_time: "የጀመረበት {time}",
    finished_time: "ያበቃበት {time}",
    score_badge: "ነጥብ {score}",
    no_scored_trips_for_driver: "ይህ አሽከርካሪ እስካሁን የተመዘገቡ ጉዞዎች የሉትም።",
    expanded_analysis: "የተስፋፋ ትንተና",
    weekly_graph: "ሳምንታዊ ግራፍ",
    monthly_graph: "ወርሃዊ ግራፍ",
    close: "ዝጋ",
    choose_driver_from_directory: "አካውንታቸውን ለማስተዳደር ከመዝገቡ አሽከርካሪ ይምረጡ።",
    live_alerts: "የቀጥታ ማስጠንቀቂያዎች",
    alert_hard_brake: "ከባድ ብሬክ ተገኝቷል",
    alert_emergency_brake: "የድንገት ብሬክ ተገኝቷል",
    alert_hard_accel: "ከባድ ፍጥነት መጨመር ተገኝቷል",
    alert_aggressive_turn: "አደገኛ መዞር ተገኝቷል",
    alert_overspeed: "ከመጠን በላይ ፍጥነት ተገኝቷል",
    alert_severe_overspeed: "እጅግ ከፍተኛ ፍጥነት ተገኝቷል",
    alert_unstable_motion: "ያልተረጋጋ እንቅስቃሴ / ሻካራ መንገድ",
    glance_mode: "ፈጣን እይታ",
    details_mode: "ዝርዝር",
    current_speed: "የአሁኑ ፍጥነት",
    live_score: "የቀጥታ ነጥብ",
    live_telemetry: "የቀጥታ ቴሌሜትሪ",
    live_route: "የቀጥታ መስመር",
    event_timeline: "የክስተት ጊዜ መስመር",
    weather: "አየር ሁኔታ",
    data_source: "የውሂብ ምንጭ",
    device_sensor_data: "የመሣሪያ GPS + የእንቅስቃሴ ዳሳሾች",
    last_sample: "የመጨረሻ ናሙና",
    weather_provider: "ምንጭ: {source}",
    weather_at_latest_location: "በጉዞው የመጨረሻ ቦታ",
    weather_at_trip_start: "በጉዞው መነሻ ቦታ",
    weather_observed_at: "የአየር ሁኔታ ሰዓት",
    forecast: "ትንበያ",
    acceleration: "ፍጥነት መጨመር",
    location: "ቦታ",
    no_gps_fix: "ጂፒኤስ በመጠባበቅ ላይ",
    stale_weather: "የአየር ሁኔታ ትንሽ ያረጀ ሊሆን ይችላል",
    queue_capped: "{dropped} የቆዩ ሳምፕሎች ተጣሉ — ወረፋ ሞልቷል",
    offline_queued: "{count} ከመስመር ውጭ ተቀምጠዋል",
    map_and_route: "ካርታ እና መንገድ",
    open_full_map: "ሙሉ ካርታ ክፈት",
    gps_points: "የጂፒኤስ ነጥቦች",
    average_speed: "አማካይ ፍጥነት",
    provisional_score: "ጊዜያዊ — በቀጥታ ይዘምናል፣ የመጨረሻ ነጥብ መጨረሻ ላይ",
    event_counters: "የክስተት ቆጣሪዎች",
    trip_stats: "የጉዞ ስታቲስቲክስ",
    distance_km: "ርቀት",
    no_events_yet: "እስካሁን ክስተቶች አልተገኙም",
    live_fleet: "የቀጥታ መርከብ",
    active_now: "አሁን ንቁ",
    no_active_fleet_trips: "አሁን በመንገድ ላይ አሽከርካሪዎች የሉም",
    connection_live: "ቀጥታ",
    connection_stale: "ያረጀ",
    connection_disconnected: "ተቋርጧል",
    fleet_alerts: "የመርከብ ማስጠንቀቂያዎች",
    alert_accident: "የአደጋ ምልክት ተገኝቷል",
    accident_confidence: "እምነት {percent}",
    phone_handling_warning: "በማሽከርከር ጊዜ ስልክዎን ያስቀምጡ",
    phone_handling_hint: "የስልክ እንቅስቃሴ አደገኛ አሽከርካሪነት ሆኖ ሊታይ እና ውጤትዎን ሊቀንስ ይችላል።",
    vehicle_setup: "የተሽከርካሪ ማዋቀር",
    vehicle_setup_help: "የሚያሽከረክሩትን ተሽከርካሪ ይንገሩን ፣ መለየቱ ለተሽከርካሪዎ ይስተካከላል።",
    vehicle_category: "የተሽከርካሪ ምድብ",
    vehicle_type: "ሰሪ እና ሞዴል",
    vehicle_type_placeholder: "ለምሳሌ ቶዮታ ኮሮላ (አማራጭ)",
    size_class: "የመጠን ክፍል",
    compact: "ትንሽ",
    midsize: "መካከለኛ",
    large: "ትልቅ",
    drive_type: "የመንዳት አይነት",
    fwd: "FWD",
    rwd: "RWD",
    awd: "AWD",
    four_wd: "4WD",
    save_vehicle: "ተሽከርካሪ አስቀምጥ",
    edit_vehicle: "ተሽከርካሪ አርትዕ",
    vehicle_updated: "ተሽከርካሪ ተዘምኗል",
    your_vehicle: "ተሽከርካሪዎ",
    detection_tuning: "የመለየት ማስተካከያ",
    detection_tuning_help: "ከባድ ተሽከርካሪዎች ለብሬክ/መዞር ማንቂያ ቀድመው ይነሳሉ እና የበለጠ የመንገድ መንቀጥቀጥ ይታገሳሉ።",
    vehicle_mass: "ክብደት",
    step_of: "ደረጃ {current} ከ {total}",
    back: "ተመለስ",
    next: "ቀጣይ",
    finish: "ጨርስ",
    transmission: "የማርሽ አይነት",
    auto: "ኦቶማቲክ",
    manual: "ማንዋል",
    phone_placement: "ስልክዎን የት ያስቀምጣሉ?",
    mount_dashboard: "ዳሽቦርድ መቆሚያ",
    cupholder: "ጽዋ መያዣ",
    pocket: "ኪስ",
    lap: "ጭን",
    phone_placement_help: "የተስተካከለ ስልክ ብዙም አይንቀሳቀስም — ስለዚህ ሲይዙት ማስጠንቀቂያው ይስተካከላል።",
    load_level: "የጭነት መጠን",
    load_light: "ቀላል",
    load_normal: "መደበኛ",
    load_heavy: "ከባድ",
    load_level_help: "ከባድ ጭነት የብሬክ ርቀትን ያራዝመዋል፣ ስለዚህ መለኪያዎቹ ይስተካከላሉ።",
    road_context: "በብዛት የት ይነዳሉ?",
    city: "ከተማ",
    highway: "አውራ ጎዳና",
    mixed: "የተደባለቀ",
    road_context_help: "ከመጠን በላይ የፍጥነት መለየትን ፍጥነት ግምት ያዘጋጃል።",
    step_vehicle_title: "ተሽከርካሪዎ",
    step_vehicle_help: "ምድብ፣ አምራች እና መጠን ሁሉንም የመለየት መለኪያዎችን የሚወስነውን ክብደት ያዘጋጃሉ።",
    step_drivetrain_title: "የማርሽ ስርዓት",
    step_drivetrain_help: "የመንዳት አይነት እና ማርሽ የማጣደፍ እና የብሬክ ግምቶችን ያጣራሉ።",
    step_context_title: "የመንዳት አውድ",
    step_context_help: "የስልክ አቀማመጥ፣ ጭነት እና መንገዶች ሞዴሉ ጉዞዎችዎን በትክክል እንዲያነብ ያደርጋሉ።",
    step_experience_title: "የመንዳት ልምድዎ",
    step_experience_help: "የመንዳት ንድፎችን በፍትሃዊነት ለማነጻጸር ጥቂት አማራጭ መረጃዎችን ይጠይቃል። የፈቃድ ቁጥር ወይም የትውልድ ቀን አይጠየቅም።",
    step_routine_title: "የተለመደ የመንዳት ሳምንት",
    step_routine_help: "የተለመደ ሳምንትዎን ይግለጹ። ግምት በቂ ነው፤ ሁሉም መልሶች አማራጭ ናቸው።",
    step_sensing_title: "መንገድ እና የስልክ አቀማመጥ",
    step_sensing_help: "እነዚህ የእንቅስቃሴ ምልክቶችን እና የብሬክ ሁኔታን ለመረዳት ይረዳሉ።",
    licensed_years: "የመንጃ ፈቃድ ያለዎት ዓመታት",
    driving_days_per_week: "በተለመደ ሳምንት የሚነዱባቸው ቀናት",
    weekly_driving_hours: "በተለመደ ሳምንት የመንዳት ሰዓታት",
    primary_driving_use: "ዋና የመንዳት ምክንያት",
    use_personal: "የግል",
    use_commute: "ወደ ሥራ መሄድ",
    use_delivery: "ማድረስ",
    use_passenger_service: "የተሳፋሪ አገልግሎት",
    use_freight: "ጭነት",
    use_public_service: "የሕዝብ አገልግሎት",
    use_other: "ሌላ",
    typical_time_of_day: "ብዙውን ጊዜ መቼ ይነዳሉ?",
    daytime: "በቀን",
    nighttime: "በሌሊት",
    road_surface: "በብዛት የሚጠቀሙበት የመንገድ አይነት",
    surface_paved: "አስፋልት",
    surface_mixed: "የተለያዩ ወለሎች",
    surface_unpaved: "አስፋልት ያልሆነ",
    safety_training: "መደበኛ የመንጃ ደህንነት ስልጠና ወስደዋል?",
    training_yes: "አዎ",
    training_no: "አይ",
    model_data_choice: "የውሂብ ምርጫዎ",
    model_data_choice_help: "የጉዞ ውሂብ የጉዞ ታሪክዎን እና የደህንነት ውጤቶችን ለማቅረብ ይጠቀማል። የመለያ ዝርዝሮችዎን የማያካትት የጉዞ ውሂብ ለወደፊት ሞዴል ማሻሻያ እንዲውል በተለይ መምረጥ ይችላሉ።",
    model_improvement_opt_in: "የመለያ ዝርዝሮቼን የማያካትት የጉዞ ውሂብ ለሞዴል ማሻሻያ እንዲውል ፍቀድ",
    model_improvement_help: "አማራጭ ነው። የጉዞ ውጤቶችዎን አይቀይርም። በኋላ በአሽከርካሪ መገለጫዎ ውስጥ መቀየር ይችላሉ።",
    profile_data_note: "ትክክለኛ የልደት ቀን፣ የቤት አድራሻ፣ ስልክ ቁጥር ወይም የፈቃድ ቁጥር አንጠይቅም። አካባቢ የሚሰበሰበው ንቁ ጉዞ ሲኖር ብቻ ነው።",
    model_opted_in: "ለወደፊት ሞዴል ማሻሻያ ፈቅደዋል",
    model_opted_out: "ለወደፊት ሞዴል ማሻሻያ አልመረጡም",
    number_range_help: "በታየው ክልል ውስጥ ቁጥር ያስገቡ ወይም ባዶ ይተዉት።",
    driver_profile: "የአሽከርካሪ መገለጫ",
    edit_driver_profile: "መገለጫውን ይመልከቱ ወይም ያስተካክሉ",
    step_review_title: "ግምገማ",
    step_review_help: "ይህ መለየትዎን የሚያስተካክል ነው። በማንኛውም ጊዜ በቅንብሮች መቀየር ይችላሉ።",
    samples_word: "ሳምፕሎች",
  },
  om: {
    home: "Mana",
    drivers: "Ooftota",
    driver_record: "Galmee Ooftotaa",
    workspace: "Bakka hojii",
    app_tagline: "Safartuu imalaa yeroo dhugaa, qabxii AI, fi gamaaggama oftootaa bakka tokko keessatti.",
    active_trip: "Imala Itti Jiru",
    trip_results: "Bu'aa Imalaa",
    trip_history: "Seenaa Imalaa",
    trip_details: "Ibsa imalaa",
    download_trip_data: "Deetaa GPS fi seensaraa imalaa buusi",
    download_failed: "Buusuu hin milkoofne",
    data_exports: "Deetaa alatti baafamu",
    app_backup_title: "Kuusaa deetaa app guutuu",
    download_app_backup: "Kuusaa app buusi",
    app_backup_help: "Gabateewwan CSV odeeffannoo dhuunfaa fi bakka imalaa qabu; faayila sana nageenyaan kuusi. Jechoonni iccitii fi odeeffannoon mirkaneessaa hin dabalaman.",
    review_dashboard: "Boordii gamaaggamaa",
    settings: "Qindaa'ina",
    loading_app: "Appiin fe'amaa jirti...",
    signed_in_as: "Akka kanaan seente",
    driver_account: "Herrega oftootaa",
    theme: "Bifa",
    light: "Ifaa",
    dark: "Dukkana",
    language: "Afaan",
    connection: "Walqunnamtii",
    connection_saved: "Qindaa'inni walqunnamtii kuufameera.",
    account: "Herrega",
    english: "English",
    amharic: "አማርኛ",
    oromo: "Afaan Oromoo",
    sign_out: "Ba'i",
    safe_driving: "DrivePulse",
    sign_in_start: "Seeniitii oofuu jalqabi",
    auth_intro: "Bifa filadhu, backend waliin walqabsiifadhu, sana booda seeni yookaan galmaa'i.",
    login: "Seeni",
    register: "Galmaa'i",
    email: "Imeelii",
    password: "Jecha icciitii",
    driver_email_placeholder: "driver@example.com",
    password_placeholder: "Qubee 8 yoo xiqqaate",
    login_to_app: "Appitti seeni",
    register_continue: "Galmaa'ii itti fufi",
    backend_status: "Haala backend",
    backend_hidden: "URL backend keessaa environment irraa qindaa'a; app keessatti hin mul'atu.",
    current_backend: "Backend ammaa",
    drive_overview: "Ilaalcha oofuu",
    dashboard_intro: "Haala imalaa yeroo dhugaa, qabxii dhiyoo, fi taateewwan uumaman bakka tokko keessatti.",
    today_score: "Qabxii har'aa",
    today_summary: "Cuunfaa har'aa",
    avg_score: "Qabxii Giddu Galeessaa",
    avg_confidence: "Amanamummaa Giddu Galeessaa",
    trips_analyzed: "Imaloota Madaalamanii",
    open_live_trip: "Imala yeroo dhugaa bani",
    finalize_workflow: "Adeemsa xumuri",
    start_monitoring: "Hordoffii jalqabi",
    risk: "Balaa",
    confidence: "Amanamummaa",
    events: "Taateewwan",
    trip_lifecycle: "Marsaa imalaa",
    active_trip_monitor: "Hordoffii imalaa itti jiru",
    trip_in_progress: "Imalli itti jira",
    ready_to_finalize: "Xumuruuf qophii",
    no_active_trip: "Imalli itti jiru hin jiru",
    elapsed_time: "Yeroo darbe",
    ended_at: "Yeroo itti xumurame",
    samples_uploaded: "Sampileen ol ba'an",
    samples_queued: "Sampileen tarreefaman",
    sync_status: "Haala walsimsiisaa",
    live: "Yeroo dhugaa",
    paused: "Dhaabbate",
    idle: "Hojii malee",
    current_upload_health: "Haala ol-ba'ii ammaa",
    last_sensor_batch: "Tuuta seensorii dhumaa {time} ol ba'e.",
    trip_ready_processing: "Imalli kun xumurameera; itti fufiinsa xumuraaf qophii dha.",
    start_trip_prompt: "Hordoffii jalqabuuf imala jalqabi.",
    open_trip: "Imala bani",
    end_trip: "Imala xumuri",
    open_active_trip_page: "Fuula imalaa itti jiru bani",
    start_trip: "Imala jalqabi",
    previous_finalized_trip: "Imala duraan xumurame",
    trip_result: "Bu'aa imalaa",
    open_results: "Bu'aa bani",
    no_finalized_trip: "Imalli xumurame hin jiru",
    finalize_trip_help: "Qabxii, balaa, amanamummaa, sababoota fi taateewwan as argachuuf imala xumuri.",
    top_reasons: "Sababoota gurguddoo",
    recent_trips: "Imaloota dhiyoo",
    no_finalized_trips_yet: "Imaloonni xumuraman hin jiran",
    finalized_trips_history_help: "Imaloonni xumuraman as ni mul'atu; fuula ibsaa keessaa banamu.",
    generated_events: "Taateewwan uumaman",
    latest_event_summary: "Cuunfaa taateewwanii dhiyoo",
    generated_events_empty: "Taateewwan uumaman erga imalli xumuramee booda as ni mul'atu.",
    results_page_empty: "Imala xumuri; backend qabxii, balaa, amanamummaa, sababoota fi taateewwan uumaman fuula kana guuta.",
    probability: "Iti-ta'umsa",
    processed: "Itti fufiinsa xumurame",
    no_reasons_yet: "Sababootni imalaa hin jiran.",
    events_empty_after_finalize: "Kaardoonni taateewwanii erga imalli xumuramee booda as ni mul'atu.",
    results_quick_read: "Cuunfaa gabaabaa",
    results_steady_title: "Imala tasgabbaa'aa",
    results_mixed_title: "Fooyya'iinsaaf carraa jira",
    results_attention_title: "Yeroo muraasni of eeggannoo dabalataa barbaadu",
    results_no_score_title: "Qabxiin kee asitti mul'ata",
    results_steady_help: "Qabxiin kee imala sirrii agarsiisa. Amala gaarii kana itti fufi.",
    results_mixed_help: "Yeroo muraasni qabxii kee gadi buusan. Jijjiirama xiqqoon imala itti aanu fooyyessuu danda'a.",
    results_attention_help: "Yeroo muraasni of eeggannoo dabalataa barbaadu. Mallattoolee armaan gadii ilaali; imala itti aanu irratti suuta jedhi.",
    results_no_score_help: "Imala tokko xumuri; cuunfaa ifa ta'e argatta.",
    results_score_scale: "Qabxiin ol'aanaan imala nageenya qabu agarsiisa.",
    results_signals_count: "Mallattoolee konkolaachisummaa {count}",
    results_one_signal: "Mallattoo konkolaachisummaa 1",
    results_no_signals: "Imala kana irratti mallattooleen konkolaachisummaa barbaachisoon hin argamne.",
    score_out_of_100: "100 keessaa",
    score_learn_more: "Akkaataa qabxiin itti hojjetu ilaali",
    score_learn_more_title: "Qabxiin kee akkamitti hojjetaa?",
    score_learn_more_intro: "Qabxiin imala kee mallattoolee nageenyaa imala kana keessatti galmaa'an cuunfa. Of ilaaluuf qajeelfama dha malee murtii si irratti kennamu miti.",
    score_learn_more_scale_title: "Safartuu salphaa 0–100",
    score_learn_more_scale_body: "Qabxiin ol'aanaan akkaataa konkolaachisummaa nageenya qabu odeeffannoo galmaa'e keessatti agarsiisa.",
    score_learn_more_signals_title: "Maaltu irratti dhiibbaa qaba?",
    score_learn_more_signals_body: "Haalli odeeffannoo GPS fi sochii irraa argame bu'aa jijjiiruu danda'a. Sababoota fi mallattoolee imala kanaa ilaali.",
    score_learn_more_feedback_title: "Sirrii hin fakkaatuu?",
    score_learn_more_feedback_body: "Waan sirrii hin taane nutti himi. Yaadni kee gamaaggama bulchaatiif imala kana waliin kuufama.",
    score_feedback_not_satisfied: "Qabxii kanaan hin quufnee?",
    score_feedback_button: "Yaada ergi",
    score_feedback_title: "Akka hubannu nu gargaari",
    score_feedback_intro: "Yaadni kee imala kana waliin kuufamee garee bulchaatiif mul'ata.",
    score_feedback_category: "Maaltu sirrii hin fakkaatu?",
    score_feedback_score_inaccurate: "Qabxiin imala koo hin ibsu",
    score_feedback_event_inaccurate: "Mallattoon konkolaachisummaa tokko dogoggora fakkaata",
    score_feedback_missing_context: "Haalli barbaachisaan hin ilaalamne",
    score_feedback_other: "Waan biraa",
    score_feedback_notes: "Yaada dabali (filannoo)",
    score_feedback_placeholder: "Waa'ee imala kee xiqqoo nutti himi",
    score_feedback_send: "Yaada ergi",
    score_feedback_sent: "Galatoomi. Yaadni kee gamaaggama bulchaatiif ergameera.",
    score_feedback_error: "Yaada kee erguu hin dandeenye. Maaloo irra deebi'ii yaali.",
    results_show_reasons: "Qabxii kanaaf maaltu sababa ta'e?",
    results_hide_reasons: "Bal'ina dhoksi",
    results_show_events: "Mallattoolee konkolaachisummaa ilaali",
    results_hide_events: "Mallattoolee dhoksi",
    admin_review_context: "Haala gamaaggamaa",
    admin_review_context_help: "Bu'aa sirnichaa gamaaggama namaa wajjin wal bira qabi.",
    admin_review_differs: "Gamaaggamni namaa sirnichaa irraa adda",
    admin_review_agrees: "Gamaaggamni namaa sirnichaa wajjin wal sima",
    admin_review_pending: "Gamaaggama namaa eegaa jira",
    admin_model_version: "Fooyya'iinsa moodeelaa",
    admin_feature_version: "Fooyya'iinsa amalootaa",
    admin_reviewed_label: "Gamaaggama namaa",
    driver_score_feedback: "Yaada qabxii konkolaachisaa",
    choose_trip_details: "Imala xumurame seenaa irraa filadhu; ibsa guutuu isaa bani.",
    back_to_history: "Gara seenaatti deebi'i",
    reasons: "Sababoota",
    no_reasons_for_trip: "Imala kanaaf sababootni hin uumamne.",
    no_events_for_trip: "Imala kanaaf taateewwan hin jiran.",
    backend_settings: "Qindaa'ina backend",
    backend_hidden_settings: "URL backend environment irraa dubbifama; fayyadamtoonni app keessatti jijjiiruu hin danda'an.",
    connected_health: "Haala walqabsiisummaa",
    refresh_data: "Deetaa haaromsi",
    session_theme: "Kutaa fi bifa",
    session_theme_help: "Fuula kana irraa bifa jijjiiruu fi herrega keessaa bahuu dandeessa.",
    finalized_trip_review: "Gamaaggama imalaa xumurame",
    items_need_review: "{count} wantoota gamaaggama barbaadan",
    review_empty: "Dura imaloota muraasa xumuri; gamaaggamaaf as ni mul'atu.",
    admin_ops: "Hojii adminii",
    driver_safety_command: "Bulchiinsa nageenya oftootaa",
    admin_dashboard_intro: "Balaa fleet ilaali, oftoota cimaa adda baasi, imaloota ilaalcha nama barbaadan saffisaan banuu dandeessi.",
    trips_tracked: "Imaloota hordofaman",
    need_review: "Gamaaggama barbaada",
    average_score: "Qabxii giddugaleessaa",
    average_confidence: "Amanamummaa giddugaleessaa",
    trips_word: "imaloota",
    high_risk: "balaa olaanaa",
    best_driver: "Ooftuu keessaa caalu",
    top_performer: "Kan hojii olaanaa agarsiise",
    open_latest_trip: "Imala isa dhumaa bani",
    top_performer_help: "Kan hojii olaanaa agarsiise kan mul'atu erga oftuun imala xumurame 5 qabaatee booda.",
    drivers_to_watch: "Ooftota hordofamuu qaban",
    attention_queue: "Tarree xiyyeeffannoo",
    open_review: "Gamaaggama bani",
    pending_reviews_high_risk: "Gamaaggamni {pending} eegaa jira, imaloonni balaa olaanaa {highRisk}",
    no_watchlist_pressure: "Ammaaf dhiibbaa tarree hordoffii hin jiru.",
    risk_mix: "Walmakaa balaa",
    fleet_risk_breakdown: "Caccabsa balaa fleet",
    score_distribution: "Raabsa qabxii",
    trips_by_score_band: "Imaloota kutaa qabxii irratti",
    recent_activity: "Sochii dhiyoo",
    trips_that_just_landed: "Imaloota amma dhufan",
    waiting: "{count} eegaa jira",
    driver_directory: "Galmee oftootaa",
    manage_fleet_access: "Seensa fleet to'adhu",
    driver_directory_intro: "Galmee oftuu kamiyyuu bani, imaloota isaa ilaali, seensawwan jijjiiri, yookaan hayyama haqii.",
    all_drivers: "Ooftota hunda",
    active_accounts: "Herregawwan hojii irra jiran {count}",
    search_drivers: "Ooftota barbaadi",
    search_driver_placeholder: "Imeeliidhaan barbaadi",
    drivers_matching: "Ooftota walsiman {count}",
    trips_recorded: "Imaloonni galmaa'an {count}",
    last_trip: "Imala dhumaa: {time}",
    no_driver_accounts: "Herregni oftootaa hanga ammaatti hin uumamne.",
    no_drivers_match_search: "Barbaacha kee waliin oftuun wal simatu hin jiru.",
    edit_credentials: "Ragaa seensaa gulaali",
    new_password: "Jecha icciitii haaraa",
    leave_blank_keep_password: "Kan amma jiru eeguuf duwwaa dhiisi",
    cancel: "Dhiisi",
    save: "Kuusi",
    delete: "Haqi",
    delete_driver: "Ooftuu haqii",
    delete_driver_confirm: "{email} fi imaloota isaa hunda haqxaa? Kun deebi'ee hin jijjiiramu.",
    driver_deleted_title: "Ooftuun haqame",
    driver_deleted_message: "Herregni ooftuu fi daataan imala isaa haqamaniiru.",
    selected_trip: "Imala filatame",
    trip_review_detail: "Ibsa gamaaggama imalaa",
    trip_id: "Paastoo imalaa",
    predicted_label: "Mallattoo dursee himame",
    rule_score: "Qabxii seeraa",
    model_influence: "Dhiibbaa moodeelii",
    review_notes: "Yaadannoo gamaaggamaa",
    review_notes_placeholder: "Sababa gamaaggama kee itti dabali",
    mark_safe: "Nageenya qaba jedhi",
    mark_risky: "Balaa qaba jedhi",
    clear_label: "Mallattoo haqi",
    clear_input: "Barreeffama haqi",
    events_label: "Taateewwan",
    no_events: "Taateewwan hin jiran",
    all_trips_history: "Seenaa imalootaa hunda",
    latest_finalized_trip: "Imala dhiyoo xumurame",
    post_analysis_summary: "Cuunfaa itti fufiinsa boodaa",
    trip_ended: "Imalli xumurame",
    trip_driver: "Oofaa",
    trip_vehicle: "Konkolaataa",
    started: "Jalqabe",
    ended: "Xumurame",
    finalize_trip: "Imala xumuri",
    finalize_again: "Amma deebi'ii xumuri",
    open_trip_results: "Bu'aa imalaa bani",
    no_active_trip_prompt: "Amma imalli itti jiru hin jiru. Hordoffii jalqabuuf imala jalqabi.",
    location_access_intro: "Daandii imala keessanii galmeessuuf yeroo appicha fayyadamtan hayyama bakka kennaa. Sensaroonni sochii bilbilaa hayyama addaa hin barbaadan.",
    location_access_denied: "Hayyamni bakka cufameera. Daandii imalaa galmeessuuf qindaa'ina appii keessatti banuu.",
    allow_location: "Hayyama bakka kenni",
    open_app_settings: "Qindaa'ina appii bani",
    park_before_controls: "Nageenyaaf, oofuu dura imala qopheessaa; yeroo dhaabbattan qofa to'annoo fayyadamaa.",
    score_scale_explanation: "Qabxiin 0 hanga 100 dha; qabxiin ol'aanaan imala nageenya qabu agarsiisa. Sababoonni armaan gadii mallattoolee bu'aa kanaaf gumaachan ibsu.",
    show_location: "Bakka agarsiisi",
    hide_location: "Bakka dhoksi",
    confirm_password: "Jecha icciitii mirkaneessi",
    error_title: "Rakkoon tokko uumame",
    input_error_title: "Maaloo odeeffannoo kee mirkaneessi",
    invalid_credentials_error: "Email ykn jechi icciitii sirrii miti.",
    email_invalid: "Itti fufuuf teessoo email sirrii galchi.",
    password_required: "Itti fufuuf jecha icciitii galchi.",
    password_length_help: "Qubee 8 hanga 72 fayyadami.",
    password_mismatch: "Jechoonni icciitii wal hin siman.",
    driver_signup_help: "Herrega konkolaachisaa uumi. Hayyamni bulchaa garee dhaabbata keetiin kennama.",
    driver_first_trip_next: "Itti aanu: konkolaataa filadhu, achiis imala jalqabaa dura hayyama bakka kenni.",
    admin_access_help: "Hayyama barbaaddaa? Bulchaa garee kee akka herrega kee uumu yookaan banu gaafadhu.",
    create_driver_account: "Herrega tokkoon jalqabi.",
    more: "Dabalataa",
    pause: "Hafura dhaabi",
    play: "Taphachiisi",
    sync_sensor_batch: "Tuuta seensorii walsimsiisi",
    uploading_live_samples: "Sampileen yeroo dhugaa walitti qabamoo jira",
    samples_waiting_sync: "{count} sampileen walsimsiisuu eeggachaa jiran",
    last_synced_time: "Yeroo dhumaa walsimsiifame {time}",
    edit: "Gulaali",
    overall_score: "Qabxii waliigalaa",
    scored_trips: "Imaloota qabxii qaban",
    high_risk_trips: "Imaloota balaa olaanaa",
    last_trip_label: "Imala dhumaa",
    improvement_tracking: "Hordoffii fooyya'iinsaa",
    driver_trend_graph: "Graafii dalagaa oftuu",
    weekly: "Torbeessaa",
    monthly: "Ji'ootaa",
    maximize_graph: "Graafii guddisi",
    trend_chart_hint: "Gidduu ilaallacha torbeessaa fi ji'ootaa jijjiiri. Yeroo dalagaa itti ilaaluuf bakka dabalataa barbaaddetti graafii guddisi.",
    current_avg: "Gidduugaleessa ammaa",
    previous_avg: "Gidduugaleessa duraa",
    trips_in_period: "Imaloota yeroo sana keessa",
    weekly_trend: "Dalagaa torbeessaa",
    monthly_trend: "Dalagaa ji'ootaa",
    last_8_weeks: "Torban 8 dhumaa",
    last_6_months: "Ji'a 6 dhumaa",
    average_safety_score: "Qabxii nageenyaa gidduugaleessaa",
    trips_in_each_period: "Imaloota yeroo tokko tokkoo keessa",
    all_driver_trips: "Imaloota oftuu hunda",
    back_to_drivers: "Gara oftootaa deebi'i",
    started_time: "Yeroo itti jalqabame {time}",
    finished_time: "Yeroo itti xumurame {time}",
    score_badge: "Qabxii {score}",
    no_scored_trips_for_driver: "Oftuun kun imala qabxii qabu hin qabu.",
    expanded_analysis: "Xiinxala bal'aa",
    weekly_graph: "Graafii torbeessaa",
    monthly_graph: "Graafii ji'ootaa",
    close: "Cufi",
    choose_driver_from_directory: "Galmee irraa oftuu filadhu akka herrega isaanii bulchuuf.",
    live_alerts: "Akeekkaa yeroo dhugaa",
    alert_hard_brake: "Bireekii cimaa hubatame",
    alert_emergency_brake: "Bireekii hatattamaa hubatame",
    alert_hard_accel: "Saffisni dabaluun cimaa hubatame",
    alert_aggressive_turn: "Garagalchi cimaa hubatame",
    alert_overspeed: "Saffisni ol'aanaa hubatame",
    alert_severe_overspeed: "Saffisni baay'ee ol'aanaa hubatame",
    alert_unstable_motion: "Sochiin tasgabbaa'aa hin taane / karaan cime",
    glance_mode: "Ilaalcha ariifataa",
    details_mode: "Ibsa",
    current_speed: "Saffisa ammaa",
    live_score: "Qabxii yeroo dhugaa",
    live_telemetry: "Telemeterii yeroo dhugaa",
    live_route: "Daandii yeroo dhugaa",
    event_timeline: "Yeroo taateewwanii",
    weather: "Haala qilleensaa",
    data_source: "Madda daataa",
    device_sensor_data: "GPS fi sensaroota sochii meeshaa",
    last_sample: "Sampilii dhumaa",
    weather_provider: "Madda: {source}",
    weather_at_latest_location: "Iddoo imala dhumaa irratti",
    weather_at_trip_start: "Iddoo imalli itti jalqabe irratti",
    weather_observed_at: "Yeroo haala qilleensaa",
    forecast: "Raagaya",
    acceleration: "Saffisaa dabaluu",
    location: "Iddoo",
    no_gps_fix: "GPS eeggachaa jira",
    stale_weather: "Haalli qilleensaa xiqqoo dulloomee ta'uu danda'a",
    queue_capped: "Sampileen dheeraan {dropped} darban — tarree guutee jira",
    offline_queued: "{count} offline kuusaman",
    map_and_route: "Maapii fi daandii",
    open_full_map: "Maappii guutuu bani",
    gps_points: "Qabxiilee GPS",
    average_speed: "Saffisa giddugaleessaa",
    provisional_score: "Yeroo fedhe — yeroo dhugaan haaroma, qabxii xumuraa dhuma irratti",
    event_counters: "Lakkoofsota taateewwanii",
    trip_stats: "Tilmaama imalaa",
    distance_km: "Fageenya",
    no_events_yet: "Hanga ammaatti taateewwan hin argamne",
    live_fleet: "Fleet yeroo dhugaa",
    active_now: "amma itti jira",
    no_active_fleet_trips: "Ooftoonni karaa irra amma hin jiran",
    connection_live: "Yeroo dhugaa",
    connection_stale: "Dulloome",
    connection_disconnected: "Citatte",
    fleet_alerts: "Akeekkaa fleet",
    alert_accident: "Adeemsi balaan ta'uu danda'ee hubatame",
    accident_confidence: "Amanamummaa {percent}",
    phone_handling_warning: "Bilbila kee gadi kaa'i yeroo ooftutti",
    phone_handling_hint: "Sochii bilbilaa akka konkolaachisuu ciminaatti fakkaatee qabxii kee hir'isuu danda'a.",
    vehicle_setup: "Qophii konkolaataa",
    vehicle_setup_help: "Mee konkolaataa ittiin oofdan nutti himaa; adda baasuun konkolaataa keetiif sirreeffama.",
    vehicle_category: "Gosa konkolaataa",
    vehicle_type: "Uumamaa fi modelii",
    vehicle_type_placeholder: "fkn. Toyota Corolla (filannoo)",
    size_class: "Gosa guddinaa",
    compact: "Xinnoo",
    midsize: "Giddu galeessa",
    large: "Guddaa",
    drive_type: "Akaakuu oofannaa",
    fwd: "FWD",
    rwd: "RWD",
    awd: "AWD",
    four_wd: "4WD",
    save_vehicle: "Konkolaataa kuus",
    edit_vehicle: "Konkolaataa jijjiiri",
    vehicle_updated: "Konkolaataan haaromfame",
    your_vehicle: "Konkolaataa kee",
    detection_tuning: "Sagalee sirreeffamaa",
    detection_tuning_help: "Konkolaattonni ulfaatoon akeekkachiisa cuuftuu/bakkachuu dursee kennu; hurguffii karaa baay'ee obsu.",
    vehicle_mass: "Ulfaatina",
    step_of: "Tarkaanfii {current} kan {total}",
    back: "Deebi'i",
    next: "Itti fufi",
    finish: "Fixi",
    transmission: "Gosa maashinaa",
    auto: "Otomaatikii",
    manual: "Harkaa",
    phone_placement: "Bilbilli kee eessa taa'a?",
    mount_dashboard: "Maxxanuu dashboard",
    cupholder: "Qabduu kubbaayaa",
    pocket: "Kiisaa",
    lap: "Safaara",
    phone_placement_help: "Bilbilli maxxanee xiqqoo socho'a — kuni yeroo bilbila qabattu akeekkachiisa sirreessa.",
    load_level: "Sadarkaa ba'aa",
    load_light: "Saldaa",
    load_normal: "Idilee",
    load_heavy: "Ulfaataa",
    load_level_help: "Ba'aan ulfaataan fageenya dhaabbii dheeressa; kanaaf safartoonni sirreeffamu.",
    road_context: "Yeroo baay'ee eessa oofta?",
    city: "Magaalaa",
    highway: "Karaa guddaa",
    mixed: "Makamaa",
    road_context_help: "Safartuu saffisaa overspeed fiixessu.",
    step_vehicle_title: "Konkolaataa kee",
    step_vehicle_help: "Gosa, uumamaa fi hamma konkolaataa keetii safara ulfinaa kan safartoota hundaa murteessu.",
    step_drivetrain_title: "Sistimii maashinaa",
    step_drivetrain_help: "Gosa oofichaa fi maashinaan saffisa fi dhaabbii murteessu.",
    step_context_title: "Haala oofichaa",
    step_context_help: "Iddoo bilbilaa, ba'aa fi karaaleen mootoo gorii kee sirriitti dubbisu.",
    step_experience_title: "Muuxannoo oofichaa kee",
    step_experience_help: "Haala oofichaa walqixa madaaluuf odeeffannoo filannoo muraasa gaafanna. Lakkoofsa hayyamaa ykn guyyaa dhalootaa hin gaafannu.",
    step_routine_title: "Ooficha kee kan barame",
    step_routine_help: "Torban kee kan barame ibsi. Tilmaamni ni gaha; deebiin hundi filannoo dha.",
    step_sensing_title: "Karaa fi bakka bilbilaa",
    step_sensing_help: "Kun mallattoo sochii fi haala dhaabbii hiikuuf gargaara.",
    licensed_years: "Waggaa hayyama oofichaa",
    driving_days_per_week: "Guyyoota torbanitti oofdu",
    weekly_driving_hours: "Sa'aatii torbanitti oofdu",
    primary_driving_use: "Sababa oofichaa inni guddaan",
    use_personal: "Dhuunfaa",
    use_commute: "Gara hojii",
    use_delivery: "Geessuu",
    use_passenger_service: "Tajaajila imaltootaa",
    use_freight: "Fe'umsaa",
    use_public_service: "Tajaajila uummataa",
    use_other: "Kan biraa",
    typical_time_of_day: "Yeroo baay'ee yoom oofda?",
    daytime: "Guyyaa",
    nighttime: "Halkan",
    road_surface: "Gosa karaa yeroo baay'ee fayyadamtu",
    surface_paved: "Karaa asfaaltii",
    surface_mixed: "Karaa makamaa",
    surface_unpaved: "Karaa asfaaltii hin qabne",
    safety_training: "Leenjii nageenya oofichaa sirnaawaa argatteettaa?",
    training_yes: "Eeyyee",
    training_no: "Lakki",
    model_data_choice: "Filannoo odeeffannoo kee",
    model_data_choice_help: "Odeeffannoon imalaa seenaa imalaa fi bu'aa nageenyaa keetiif ni fayyada. Odeeffannoon imalaa odeeffannoo herregaa kee hin qabne fooyya'iinsa moodela gara fuula duraatiif akka fayyadamu addatti filachuu dandeessa.",
    model_improvement_opt_in: "Odeeffannoon imalaa odeeffannoo herregaa koo hin qabne moodela gara fuula duraatiif akka fayyadamu hayyami",
    model_improvement_help: "Filannoo dha. Qabxii imalaa kee hin jijjiiru. Filannoo kana booda profile oftootaa keessatti jijjiiruu dandeessa.",
    profile_data_note: "Guyyaa dhalootaa guutuu, teessoo mana, lakkoofsa bilbilaa ykn lakkoofsa hayyamaa hin gaafannu. Bakki kee yeroo imalli hojii irra jiru qofa qabama.",
    model_opted_in: "Fooyya'iinsa moodela gara fuula duraatiif hayyamteetta",
    model_opted_out: "Fooyya'iinsa moodela gara fuula duraatiif hin filanne",
    number_range_help: "Lakkoofsa daangaa agarsiifame keessa galchi ykn duwwaa dhiisi.",
    driver_profile: "Profile ooftotaa",
    edit_driver_profile: "Profile ilaali ykn sirreessi",
    step_review_title: "Irra deebi'i ilaali",
    step_review_help: "Kuni adda baasuu kee sirreessa. Yeroo kamillee Settings keessatti jijjiiruu dandeessa.",
    samples_word: "sampileen",
  },
};

const dynamicMap: Record<LanguageMode, Record<string, string>> = {
  en: {},
  am: {
    low: "ዝቅተኛ",
    medium: "መካከለኛ",
    high: "ከፍተኛ",
    completed: "ተጠናቋል",
    active: "ንቁ",
    unknown: "ያልታወቀ",
    harsh_braking: "ከባድ ብሬክ",
    sharp_turn: "ቀስተ መዞር",
    rapid_acceleration: "ፈጣን ፍጥነት መጨመር",
    "stable speed profile": "የፍጥነት እንቅስቃሴ የተረጋጋ ነበር",
    "small number of braking-related events": "ከብሬክ ጋር የተያያዙ ክስተቶች ብዛት ትንሽ ነበር",
    "high model confidence from consistent patterns": "ከተመሳሳይ ንድፎች የተነሳ የሞዴሉ እምነት ከፍተኛ ነበር",
    "no reasons generated.": "ምክንያቶች አልተፈጠሩም።",
  },
  om: {
    low: "Gadi-aanaa",
    medium: "Giddugaleessa",
    high: "Ol-aanaa",
    completed: "Xumurame",
    active: "Itti jira",
    unknown: "Hin beekamne",
    harsh_braking: "Bireekii cimaa",
    sharp_turn: "Garagalcha cimaa",
    rapid_acceleration: "Ariitii saffisaa",
    "stable speed profile": "Saffisni tasgabbaa'aa ture",
    "small number of braking-related events": "Taateewwan bireekii waliin walqabatan muraasa turan",
    "high model confidence from consistent patterns": "Akkaataa wal-fakkaataa irraa amanamummaan moodeelii olaanaa ture",
    "no reasons generated.": "Sababni hin uumamne.",
  },
};

function interpolate(template: string, vars?: Record<string, string | number>) {
  if (!vars) {
    return template;
  }
  return Object.entries(vars).reduce((result, [key, value]) => result.replaceAll(`{${key}}`, String(value)), template);
}

export function useI18n() {
  const { languageMode } = useApp();

  function t(key: TranslationKey, vars?: Record<string, string | number>) {
    return interpolate(translations[languageMode][key] || translations.en[key] || key, vars);
  }

  function translateDynamic(value?: string | null) {
    if (!value) {
      return "";
    }
    if (languageMode === "en") {
      return value;
    }
    const normalized = value.trim().toLowerCase();
    const underscored = normalized.replace(/\s+/g, "_");
    return dynamicMap[languageMode][normalized] || dynamicMap[languageMode][underscored] || value;
  }

  return { languageMode, t, translateDynamic };
}
