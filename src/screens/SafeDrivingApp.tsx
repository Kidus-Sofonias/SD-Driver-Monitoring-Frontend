import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import * as Location from "expo-location";

import { AuthScreen } from "./AuthScreen";
import { AdminDashboardScreen } from "./AdminDashboardScreen";
import { AdminDriverDetailScreen } from "./AdminDriverDetailScreen";
import { AdminDriversScreen } from "./AdminDriversScreen";
import { AdminPartnersScreen } from "./AdminPartnersScreen";
import { DashboardScreen } from "./DashboardScreen";
import { DriveScreen } from "./DriveScreen";
import { ResultsScreen } from "./ResultsScreen";
import { TripDetailScreen } from "./TripDetailScreen";
import { ReviewScreen } from "./ReviewScreen";
import { SettingsScreen } from "./SettingsScreen";
import { TripsScreen } from "./TripsScreen";
import { VehicleSetupScreen } from "./VehicleSetupScreen";
import { MorphingNavigation, type MorphNavItem } from "../components/MorphingNavigation";
import { FeedbackModal } from "../components/FeedbackModal";
import { ShimmerText } from "../components/Motion";
import { useI18n } from "../i18n";
import type { AdminDriver } from "../types/api";
import { useApp } from "../state/AppContext";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

type TabKey = "dashboard" | "drive" | "results" | "trips" | "tripDetail" | "review" | "settings" | "drivers" | "driverDetail" | "partners" | "vehicleSetup";

export function SafeDrivingApp() {
  const colors = useThemeColors();
  const { t } = useI18n();
  const {
    booting,
    clearError,
    clearSelectedAdminDriver,
    clearSelectedReview,
    clearSelectedTripDetail,
    error,
    loadAdminDriver,
    loadReview,
    loadTripDetail,
    selectedAdminDriver,
    session,
    startTrip,
    vehicleProfile,
    vehicleProfileLoading,
  } = useApp();
  const isAdmin = Boolean(session?.user.is_admin);
  // Phase 3: drivers must pick a vehicle once before entering the app; the
  // gate clears as soon as a profile exists (admins skip onboarding).
  const needsVehicleOnboarding = Boolean(
    session && !isAdmin && !vehicleProfileLoading &&
    (vehicleProfile === null || (vehicleProfile.onboarding_version ?? 0) < 2)
  );
  const [tab, setTab] = useState<TabKey>("dashboard");
  const [adminReturnTab, setAdminReturnTab] = useState<"review" | "drivers" | "dashboard" | "driverDetail" | "trips" | "partners">("review");
  const [navigationExpanded, setNavigationExpanded] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [pageErrorSource, setPageErrorSource] = useState<string | null>(null);
  const [permissionRevision, setPermissionRevision] = useState(0);
  const pageScrollRef = useRef<ScrollView | null>(null);
  const previousUserIdRef = useRef<string | null>(null);
  const activePageKey = session ? tab : "auth";
  const tabs: Array<{ key: TabKey; label: string }> = isAdmin
    ? [
        { key: "dashboard", label: t("home") },
        { key: "trips", label: t("trip_history") },
        { key: "drivers", label: t("drivers") },
        { key: "partners", label: "Partners" },
        { key: "review", label: t("review_dashboard") },
        { key: "settings", label: t("settings") }
      ]
    : [
        { key: "dashboard", label: t("home") },
        { key: "drive", label: t("active_trip") },
        { key: "results", label: t("trip_results") },
        { key: "trips", label: t("trip_history") },
        { key: "settings", label: t("settings") }
      ];
  const primaryTabKeys: TabKey[] = isAdmin ? ["dashboard", "trips", "review"] : ["dashboard", "drive", "trips"];
  const primaryTabs = tabs.filter((item) => primaryTabKeys.includes(item.key));

  useEffect(() => {
    if (isAdmin && tab !== "dashboard" && tab !== "review" && tab !== "settings" && tab !== "tripDetail" && tab !== "drivers" && tab !== "driverDetail" && tab !== "trips" && tab !== "partners") {
      setTab("dashboard");
    }
  }, [isAdmin, tab]);

  useEffect(() => {
    if (!isAdmin && (tab === "review" || tab === "drivers" || tab === "driverDetail")) {
      setTab("dashboard");
    }
  }, [isAdmin, tab]);

  useEffect(() => {
    if (tab === "driverDetail" && !selectedAdminDriver) {
      setTab("drivers");
    }
  }, [selectedAdminDriver, tab]);

  useEffect(() => {
    const currentUserId = session?.user.id || null;
    if (previousUserIdRef.current !== currentUserId) {
      setTab("dashboard");
      setAdminReturnTab("review");
      setNavigationExpanded(false);
      clearSelectedReview();
      clearSelectedTripDetail();
      clearSelectedAdminDriver();
      previousUserIdRef.current = currentUserId;
    }
  }, [clearSelectedAdminDriver, clearSelectedReview, clearSelectedTripDetail, session?.user.id]);

  useEffect(() => {
    pageScrollRef.current?.scrollTo({ x: 0, y: 0, animated: false });
  }, [activePageKey]);

  useEffect(() => {
    if (!error) {
      return;
    }
    setPageError(error);
    setPageErrorSource(activePageKey);
  }, [activePageKey, clearError, error]);

  useEffect(() => {
    if (!pageError || !pageErrorSource || pageErrorSource === activePageKey) {
      return;
    }
    setPageError(null);
    setPageErrorSource(null);
    clearError();
  }, [activePageKey, clearError, pageError, pageErrorSource]);

  async function handleStartTrip() {
    if (Platform.OS !== "web") {
      let permission: Awaited<ReturnType<typeof Location.getForegroundPermissionsAsync>>;
      try {
        permission = await Location.getForegroundPermissionsAsync();
      } catch {
        setPermissionRevision((revision) => revision + 1);
        setTab("drive");
        return;
      }
      if (!permission.granted) {
        if (!permission.canAskAgain) {
          setPermissionRevision((revision) => revision + 1);
          setTab("drive");
          return;
        }
        Alert.alert(t("location"), t("location_access_intro"), [
          { text: t("cancel"), style: "cancel", onPress: () => setTab("drive") },
          { text: t("allow_location"), onPress: () => void requestLocationAndStartTrip() },
        ]);
        return;
      }
    }
    await startTrip();
    setTab("drive");
  }

  async function requestLocationAndStartTrip() {
    let permission: Awaited<ReturnType<typeof Location.requestForegroundPermissionsAsync>>;
    try {
      permission = await Location.requestForegroundPermissionsAsync();
    } catch {
      setPermissionRevision((revision) => revision + 1);
      setTab("drive");
      return;
    }
    if (!permission.granted) {
      setPermissionRevision((revision) => revision + 1);
      setTab("drive");
      return;
    }
    await startTrip();
    setTab("drive");
  }

  async function handleOpenTripDetail(tripId: string) {
    // Clear stale data so the detail screen shows loading state instead of old data
    clearSelectedTripDetail();
    clearSelectedReview();
    // Navigate immediately for instant feedback, then load data in background
    setAdminReturnTab(tab === "driverDetail" ? "driverDetail" : tab === "review" ? "review" : "trips");
    setTab("tripDetail");

    if (isAdmin) {
      if (tab === "driverDetail") {
        await loadTripDetail(tripId);
      } else {
        await loadReview(tripId);
      }
    } else {
      await loadTripDetail(tripId);
    }
  }

  async function handleAdminOpenTripDetail(tripId: string) {
    // For admin viewing a review - load with review data
    clearSelectedTripDetail();
    clearSelectedReview();
    setAdminReturnTab("review");
    setTab("tripDetail");
    await loadReview(tripId);
  }

  async function handleOpenAdminDriver(driver: AdminDriver) {
    // Navigate immediately for instant feedback
    setTab("driverDetail");
    // Don't clear selectedAdminDriver here — a useEffect auto-navigates away when it's null.
    // Keep old driver visible while loading new data (loadAdminDriver overwrites it).
    await loadAdminDriver(driver);
  }

  function navigate(nextTab: TabKey) {
    setTab(nextTab);
    if (nextTab !== "tripDetail") {
      clearSelectedReview();
      clearSelectedTripDetail();
    }
    if (nextTab !== "drivers" && nextTab !== "driverDetail") {
      clearSelectedAdminDriver();
    }
  }

  const pageTitle = useMemo(() => {
    if (tab === "tripDetail") {
      return t("trip_details");
    }
    if (tab === "driverDetail") {
      return t("driver_record");
    }
    if (tab === "partners") {
      return "Partner access";
    }
    if (tab === "vehicleSetup") {
      return t("vehicle_setup");
    }
    return tabs.find((item) => item.key === tab)?.label || t("safe_driving");
  }, [tab, tabs, t]);
  const selectedTabForNavigation: TabKey = tab === "tripDetail" ? (isAdmin ? adminReturnTab === "driverDetail" ? "drivers" : adminReturnTab : "trips") : tab === "driverDetail" ? "drivers" : tab === "vehicleSetup" ? "settings" : tab;
  const navigationItems: MorphNavItem[] = tabs.map((item) => ({ key: item.key, label: item.label, icon: item.key === "dashboard" ? "home" : item.key === "drive" ? "drive" : item.key === "results" ? "results" : item.key === "trips" ? "trips" : item.key === "drivers" ? "drivers" : item.key === "review" ? "review" : item.key === "partners" ? "partners" : "settings" }));
  const primaryNavigationItems = primaryTabs.map((item) => navigationItems.find((navItem) => navItem.key === item.key)!);

  let content = isAdmin
    ? <AdminDashboardScreen onOpenReview={() => setTab("review")} onOpenTrip={handleOpenTripDetail} />
    : <DashboardScreen onOpenDrive={() => setTab("drive")} onOpenResults={() => setTab("results")} onOpenTrip={handleOpenTripDetail} onStartTrip={handleStartTrip} />;
  if (tab === "drive") {
    content = <DriveScreen key={permissionRevision} onStartTrip={() => void handleStartTrip()} onOpenResults={() => setTab("results")} onFinalized={handleOpenTripDetail} />;
  } else if (tab === "results") {
    content = <ResultsScreen />;
  } else if (tab === "trips") {
    content = <TripsScreen onOpenTrip={handleOpenTripDetail} onStartTrip={handleStartTrip} />;
  } else if (tab === "tripDetail") {
    content = <TripDetailScreen onBack={() => setTab(isAdmin ? adminReturnTab : "trips")} />;
  } else if (tab === "review") {
    content = <ReviewScreen onOpenTripDetail={handleAdminOpenTripDetail} />;
  } else if (tab === "drivers") {
    content = <AdminDriversScreen onOpenDriver={handleOpenAdminDriver} />;
  } else if (tab === "driverDetail") {
    content = <AdminDriverDetailScreen onBack={() => setTab("drivers")} onOpenTrip={handleOpenTripDetail} />;
  } else if (tab === "partners") {
    content = <AdminPartnersScreen />;
  } else if (tab === "settings") {
    content = <SettingsScreen onOpenVehicle={() => setTab("vehicleSetup")} />;
  } else if (tab === "vehicleSetup") {
    content = <VehicleSetupScreen onDone={() => setTab("settings")} />;
  } else if (tab === "dashboard" && isAdmin) {
    content = <AdminDashboardScreen onOpenReview={() => setTab("review")} onOpenTrip={handleOpenTripDetail} />;
  }

  if (booting) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator color={colors.accentStrong} size="large" />
        <ShimmerText color={colors.accentStrong} style={[styles.bootText, { color: colors.text }]}>{t("loading_app")}</ShimmerText>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.canvas }]}>
      <ScrollView
        ref={pageScrollRef}
        style={styles.pageScroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.pageContainer}>
          {!session ? (
            <AuthScreen />
          ) : needsVehicleOnboarding ? (
            <VehicleSetupScreen onDone={() => setTab("dashboard")} />
          ) : (
            <View style={styles.shell}>
              <View style={[styles.topBar, { backgroundColor: colors.panel, borderColor: colors.line }]}>
                <Image source={require("../../assets/icon.png")} style={styles.topBrandMark} accessibilityLabel="Drive Pulse logo" />
                <View style={styles.topBarCopy}>
                  <Text style={[styles.topBarEyebrow, { color: colors.accentStrong }]}>{isAdmin ? t("admin_ops") : t("driver_account")}</Text>
                  <Text style={[styles.topBarTitle, { color: colors.heading }]}>{pageTitle}</Text>
                </View>
              </View>
              <View style={styles.mainContent}>{content}</View>
            </View>
          )}
        </View>
      </ScrollView>
      {session && !needsVehicleOnboarding ? <MorphingNavigation
        activeKey={selectedTabForNavigation}
        expanded={navigationExpanded}
        items={navigationItems}
        primaryItems={primaryNavigationItems}
        onNavigate={(key) => { setNavigationExpanded(false); navigate(key as TabKey); }}
        onToggle={() => setNavigationExpanded((value) => !value)}
      /> : null}
      <FeedbackModal
        visible={Boolean(pageError)}
        title={t("error_title")}
        message={pageError || ""}
        onDismiss={() => {
          setPageError(null);
          setPageErrorSource(null);
          clearError();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  pageScroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.md },
  pageContainer: { width: "100%", maxWidth: 1120, alignSelf: "center", gap: spacing.md },
  shell: { gap: spacing.md },
  mainContent: { gap: spacing.md, paddingBottom: spacing.md },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", gap: spacing.md },
  bootText: { fontSize: type.body, fontFamily: fontFamily.body },
  topBar: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  topBrandMark: { width: 38, height: 38, borderRadius: 7 },
  topBarCopy: { flex: 1, gap: 2 },
  topBarEyebrow: { fontSize: 9, fontWeight: "900", letterSpacing: 1.2 },
  topBarTitle: { fontSize: 17, lineHeight: 21, fontWeight: "900", fontFamily: fontFamily.display },
});
