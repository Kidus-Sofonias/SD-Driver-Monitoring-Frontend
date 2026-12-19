import React, { useEffect, useMemo, useState } from "react";
import { LayoutChangeEvent, StyleSheet, Text, View } from "react-native";

import { cleanRoutePoints } from "../lib/route";
import type { DrivingEvent, TripRoutePoint } from "../types/api";
import { radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

type LeafletBundle = {
  MapContainer: any;
  Marker: any;
  Polyline: any;
  TileLayer: any;
  Tooltip: any;
  useMap: any;
  L: any;
};

type Props = {
  points: TripRoutePoint[];
  snappedPoints?: TripRoutePoint[];
  events?: DrivingEvent[];
  height?: number;
  showLegend?: boolean;
  /** Live current position — renders a pulsing "you are here" marker that
      moves as telemetry updates (used by the live monitor). */
  currentPoint?: { lat: number; lon: number } | null;
};

type EventMarker = {
  event: DrivingEvent;
  point: TripRoutePoint;
};

export function RoutePreview({
  points,
  snappedPoints = [],
  events = [],
  height = 220,
  showLegend = true,
  currentPoint = null,
}: Props) {
  const colors = useThemeColors();
  const [canvasWidth, setCanvasWidth] = useState(0);
  const [leafletBundle, setLeafletBundle] = useState<LeafletBundle | null>(null);
  const [leafletError, setLeafletError] = useState<string | null>(null);
  const canvasHeight = height;
  const padding = 18;
  const cleanedPoints = useMemo(() => cleanRoutePoints(points), [points]);
  const cleanedSnappedPoints = useMemo(() => cleanRoutePoints(snappedPoints), [snappedPoints]);
  const projected = useMemo(() => projectRoute(cleanedPoints, canvasWidth, canvasHeight, padding), [canvasHeight, canvasWidth, cleanedPoints, padding]);
  const routeCoordinates = useMemo(() => cleanedPoints.map((point) => [point.lat, point.lon] as [number, number]), [cleanedPoints]);
  const snappedCoordinates = useMemo(
    () => cleanedSnappedPoints.map((point) => [point.lat, point.lon] as [number, number]),
    [cleanedSnappedPoints]
  );
  const eventMarkers = useMemo(() => mapEventsToRoutePoints(cleanedPoints, events), [cleanedPoints, events]);
  const projectedEvents = useMemo(
    () => projectEventMarkers(eventMarkers, cleanedPoints, projected.points),
    [cleanedPoints, eventMarkers, projected.points]
  );
  const projectedCurrent = useMemo(() => {
    if (!currentPoint || !cleanedPoints.length || !projected.points.length) {
      return null;
    }
    // Same projection math as projectRoute: reuse its bounds by feeding the
    // cleaned points and projecting the live point onto the same frame.
    const lats = cleanedPoints.map((p) => p.lat);
    const lons = cleanedPoints.map((p) => p.lon);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const latSpan = Math.max(maxLat - minLat, 0.0001);
    const lonSpan = Math.max(maxLon - minLon, 0.0001);
    const usableWidth = Math.max(canvasWidth - padding * 2, 1);
    const usableHeight = Math.max(canvasHeight - padding * 2, 1);
    return {
      x: padding + ((currentPoint.lon - minLon) / lonSpan) * usableWidth,
      y: padding + (1 - (currentPoint.lat - minLat) / latSpan) * usableHeight,
    };
  }, [canvasHeight, canvasWidth, cleanedPoints, currentPoint, projected.points, padding]);

  useEffect(() => {
    let active = true;

    async function loadLeaflet() {
      try {
        ensureLeafletCss();
        const leafletModule = await import("leaflet");
        const reactLeafletModule = await import("react-leaflet");
        if (!active) {
          return;
        }

        const L = leafletModule.default || leafletModule;
        setLeafletBundle({
          MapContainer: reactLeafletModule.MapContainer,
          Marker: reactLeafletModule.Marker,
          Polyline: reactLeafletModule.Polyline,
          TileLayer: reactLeafletModule.TileLayer,
          Tooltip: reactLeafletModule.Tooltip,
          useMap: reactLeafletModule.useMap,
          L,
        });
        setLeafletError(null);
      } catch (error) {
        if (!active) {
          return;
        }
        setLeafletBundle(null);
        setLeafletError(error instanceof Error ? error.message : "Unknown Leaflet load failure");
      }
    }

    void loadLeaflet();

    return () => {
      active = false;
    };
  }, []);

  function handleLayout(event: LayoutChangeEvent) {
    const nextWidth = Math.max(0, Math.round(event.nativeEvent.layout.width));
    if (nextWidth !== canvasWidth) {
      setCanvasWidth(nextWidth);
    }
  }

  if (leafletBundle && cleanedPoints.length >= 2) {
    return (        <LeafletRouteMap
          bundle={leafletBundle}
          points={cleanedPoints}
          routeCoordinates={routeCoordinates}
          snappedCoordinates={snappedCoordinates}
          eventMarkers={eventMarkers}
          height={height}
          showLegend={showLegend}
          currentPoint={currentPoint}
        />
    );
  }

  return (
    <View style={[styles.routeCanvasShell, { backgroundColor: colors.panelRaised, borderColor: colors.line }]} onLayout={handleLayout}>
      <View style={[styles.statusBanner, { backgroundColor: "#FFF4E5", borderColor: "#F2D1A3" }]}>
        <Text style={[styles.statusTitle, { color: "#8A4B08" }]}>
          {leafletError ? "Free map failed to load" : "Loading free map tiles"}
        </Text>
        <Text style={[styles.statusText, { color: "#8A4B08" }]}>
          {leafletError
            ? `OpenStreetMap web renderer could not load (${leafletError}). Showing fallback preview instead.`
            : "Trying the free OpenStreetMap route view. If it takes too long, the fallback preview stays visible."}
        </Text>
      </View>
      <View style={[styles.routeCanvas, { height: canvasHeight }]}>
        {projected.segments.map((segment) => (
          <View
            key={segment.key}
            style={[
              styles.routeSegment,
              {
                left: segment.left,
                top: segment.top,
                width: segment.length,
                backgroundColor: colors.accentStrong,
                transform: [{ rotate: `${segment.angle}deg` }],
              },
            ]}
          />
        ))}
        {projected.points.map((point, index) => (
          <View
            key={`${point.x}-${point.y}-${index}`}
            style={[
              styles.routePoint,
              {
                left: point.x - 4,
                top: point.y - 4,
                backgroundColor:
                  index === 0 ? "#2E9E5B" : index === projected.points.length - 1 ? "#D3505D" : colors.accent,
                borderColor: colors.panel,
              },
            ]}
          />
        ))}
        {projectedEvents.map((marker) => (
          <View
            key={`event-${marker.event.id}`}
            style={[
              styles.eventBadge,
              {
                left: marker.x - 8,
                top: marker.y - 8,
                backgroundColor: eventToneColor(marker.event.event_type),
                borderColor: colors.panel,
              },
            ]}
          />
        ))}
        {projectedCurrent ? (
          <View style={[styles.currentPulse, { left: projectedCurrent.x - 14, top: projectedCurrent.y - 14 }]}>
            <View style={[styles.currentDot, { backgroundColor: colors.accentStrong }]} />
          </View>
        ) : null}
      </View>
      {showLegend ? (
        <View style={styles.routeLegend}>
          <Text style={[styles.routeLegendText, { color: colors.text }]}>Fallback route preview is active until the free map loads.</Text>
          <Text style={[styles.routeLegendText, { color: colors.text }]}>Green = start</Text>
          <Text style={[styles.routeLegendText, { color: colors.text }]}>Red = finish</Text>
          {eventMarkers.length ? <Text style={[styles.routeLegendText, { color: colors.text }]}>Amber = event marker</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

function LeafletRouteMap({
  bundle,
  points,
  routeCoordinates,
  snappedCoordinates,
  eventMarkers,
  height,
  showLegend,
  currentPoint,
}: {
  bundle: LeafletBundle;
  points: TripRoutePoint[];
  routeCoordinates: [number, number][];
  snappedCoordinates: [number, number][];
  eventMarkers: EventMarker[];
  height: number;
  showLegend: boolean;
  currentPoint: { lat: number; lon: number } | null;
}) {
  const colors = useThemeColors();
  const startPoint = points[0];
  const endPoint = points[points.length - 1];
  const startIcon = useMemo(() => createDivIcon(bundle.L, "#2E9E5B", "S"), [bundle.L]);
  const endIcon = useMemo(() => createDivIcon(bundle.L, "#D3505D", "E"), [bundle.L]);
  const hasSnapped = snappedCoordinates.length >= 2;
  const displayCoordinates = hasSnapped ? snappedCoordinates : routeCoordinates;
  const snapMode: "snapped" | "cleaned" = hasSnapped ? "snapped" : "cleaned";

  return (
    <View style={[styles.routeCanvasShell, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
      <View style={[styles.statusBanner, { backgroundColor: "#E7F6EC", borderColor: "#B7DEC4" }]}>
        <Text style={[styles.statusTitle, { color: "#1B6B37" }]}>Free OpenStreetMap view enabled</Text>
        <Text style={[styles.statusText, { color: "#1B6B37" }]}>
          {snapMode === "snapped"
            ? "Road-snapped route is active for a more realistic path."
            : "Using cleaned GPS route (road snapping unavailable)."}
        </Text>
      </View>
      <View style={styles.leafletHost}>
        <bundle.MapContainer
          bounds={displayCoordinates}
          boundsOptions={{ padding: [24, 24] }}
          scrollWheelZoom
          style={{ height: Math.max(height, 280), width: "100%", borderRadius: 16 }}
        >
          <bundle.TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapUpdater useMap={bundle.useMap} coordinates={displayCoordinates} />
          {currentPoint ? <MapFollower useMap={bundle.useMap} currentPoint={currentPoint} /> : null}
          <bundle.Polyline positions={displayCoordinates} pathOptions={{ color: "#1677FF", weight: 4 }} />
          {startPoint ? (
            <bundle.Marker position={[startPoint.lat, startPoint.lon]} icon={startIcon}>
              <bundle.Tooltip direction="top" offset={[0, -12]} permanent={false}>
                Trip start
              </bundle.Tooltip>
            </bundle.Marker>
          ) : null}
          {endPoint && (endPoint.lat !== startPoint?.lat || endPoint.lon !== startPoint?.lon) ? (
            <bundle.Marker position={[endPoint.lat, endPoint.lon]} icon={endIcon}>
              <bundle.Tooltip direction="top" offset={[0, -12]} permanent={false}>
                Trip end
              </bundle.Tooltip>
            </bundle.Marker>
          ) : null}
          {eventMarkers.map(({ event, point }) => (
            <bundle.Marker
              key={`event-${event.id}`}
              position={[point.lat, point.lon]}
              icon={createEventIcon(bundle.L, eventToneColor(event.event_type), eventShortLabel(event.event_type))}
            >
              <bundle.Tooltip direction="top" offset={[0, -12]} permanent={false}>
                {eventTooltip(event)}
              </bundle.Tooltip>
            </bundle.Marker>
          ))}
          {currentPoint ? (
            <bundle.Marker
              position={[currentPoint.lat, currentPoint.lon]}
              icon={createCurrentIcon(bundle.L)}
              zIndexOffset={1000}
            />
          ) : null}
        </bundle.MapContainer>
      </View>
      {showLegend ? (
        <View style={styles.routeLegend}>
          <Text style={[styles.routeLegendText, { color: colors.text }]}>
            Blue line = {snapMode === "snapped" ? "road-snapped route" : "cleaned route"}
          </Text>
          <Text style={[styles.routeLegendText, { color: colors.text }]}>Green = start</Text>
          <Text style={[styles.routeLegendText, { color: colors.text }]}>Red = finish</Text>
          {eventMarkers.length ? <Text style={[styles.routeLegendText, { color: colors.text }]}>Amber = detected event</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

function MapFollower({ useMap, currentPoint }: { useMap: any; currentPoint: { lat: number; lon: number } }) {
  const map = useMap();

  useEffect(() => {
    map.panTo([currentPoint.lat, currentPoint.lon], { animate: true, duration: 0.45 });
  }, [currentPoint.lat, currentPoint.lon, map]);

  return null;
}

/** Refits map bounds whenever the route grows with new points. */
function MapUpdater({ useMap, coordinates }: { useMap: any; coordinates: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (coordinates.length >= 2) {
      const bounds = coordinates as any;
      map.fitBounds(bounds, { padding: [24, 24], maxZoom: 16, animate: true, duration: 0.3 });
    }
  }, [coordinates.length, coordinates[coordinates.length - 1]?.[0], coordinates[coordinates.length - 1]?.[1], map]);
  return null;
}

function ensureLeafletCss() {
  if (typeof document === "undefined") {
    return;
  }
  const existing = document.getElementById("leaflet-stylesheet");
  if (!existing) {
    const link = document.createElement("link");
    link.id = "leaflet-stylesheet";
    link.rel = "stylesheet";
    link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
    document.head.appendChild(link);
  }
  // Pulsing animation for the live-position marker.
  if (!document.getElementById("safe-driving-pulse-keyframes")) {
    const style = document.createElement("style");
    style.id = "safe-driving-pulse-keyframes";
    style.textContent = `
      @keyframes safeDrivingPulse {
        0% { transform: scale(0.6); opacity: 0.9; }
        100% { transform: scale(2.2); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
}

function createDivIcon(L: any, color: string, label: string) {
  return L.divIcon({
    className: "safe-driving-route-marker",
    html: `<div style="width:24px;height:24px;border-radius:999px;background:${color};border:3px solid white;display:flex;align-items:center;justify-content:center;color:white;font-weight:700;font-size:11px;box-shadow:0 2px 8px rgba(0,0,0,0.25);">${label}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function createEventIcon(L: any, color: string, label: string) {
  return L.divIcon({
    className: "safe-driving-route-event-marker",
    html: `<div style="width:18px;height:18px;border-radius:999px;background:${color};border:2px solid white;display:flex;align-items:center;justify-content:center;color:#08111C;font-weight:800;font-size:9px;box-shadow:0 2px 8px rgba(0,0,0,0.25);">${label}</div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function createCurrentIcon(L: any) {
  return L.divIcon({
    className: "safe-driving-route-current",
    html: `<div style="position:relative;width:16px;height:16px;"><span style="position:absolute;inset:0;border-radius:999px;background:rgba(34,197,94,0.35);animation:safeDrivingPulse 1.6s ease-out infinite;"></span><span style="position:absolute;inset:3px;border-radius:999px;background:#22C55E;border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></span></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function mapEventsToRoutePoints(points: TripRoutePoint[], events: DrivingEvent[]): EventMarker[] {
  if (!points.length || !events.length) {
    return [];
  }

  return events.map((event) => ({
    event,
    point:
      event.lat != null && event.lon != null
        ? {
            ts: event.occurred_at ?? event.created_at ?? new Date().toISOString(),
            lat: event.lat,
            lon: event.lon,
            speed_mps: null,
            accuracy_m: null,
          }
        : findClosestPointByTimestamp(points, event.occurred_at ?? event.created_at),
  }));
}

function findClosestPointByTimestamp(points: TripRoutePoint[], timestamp: string | null | undefined) {
  if (!timestamp) return points[0]!;
  const targetTime = new Date(timestamp).getTime();
  return points.reduce((closest, current) => {
    const currentDelta = Math.abs(new Date(current.ts).getTime() - targetTime);
    const closestDelta = Math.abs(new Date(closest.ts).getTime() - targetTime);
    return currentDelta < closestDelta ? current : closest;
  }, points[0]);
}

function projectRoute(points: TripRoutePoint[], width: number, height: number, padding: number) {
  if (!points.length || width <= 0) {
    return {
      points: [],
      segments: [] as Array<{ key: string; left: number; top: number; length: number; angle: number }>,
    };
  }

  const lats = points.map((point) => point.lat);
  const lons = points.map((point) => point.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const latSpan = Math.max(maxLat - minLat, 0.0001);
  const lonSpan = Math.max(maxLon - minLon, 0.0001);
  const usableWidth = Math.max(width - padding * 2, 1);
  const usableHeight = Math.max(height - padding * 2, 1);

  const mappedPoints = points.map((point) => ({
    x: padding + ((point.lon - minLon) / lonSpan) * usableWidth,
    y: padding + (1 - (point.lat - minLat) / latSpan) * usableHeight,
  }));

  const segments = mappedPoints.slice(1).map((point, index) => {
    const previous = mappedPoints[index];
    const dx = point.x - previous.x;
    const dy = point.y - previous.y;
    const length = Math.max(Math.sqrt(dx * dx + dy * dy), 2);
    return {
      key: `${index}-${index + 1}`,
      left: previous.x + dx / 2 - length / 2,
      top: previous.y + dy / 2 - 1.5,
      length,
      angle: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
  });

  return { points: mappedPoints, segments };
}

function projectEventMarkers(eventMarkers: EventMarker[], points: TripRoutePoint[], mappedPoints: Array<{ x: number; y: number }>) {
  return eventMarkers.map(({ event, point }) => {
    let index = points.findIndex(
      (candidate) => candidate.ts === point.ts && candidate.lat === point.lat && candidate.lon === point.lon
    );
    if (index < 0 && points.length) {
      index = points.reduce((closestIndex, candidate, candidateIndex) => {
        const closest = points[closestIndex];
        const candidateDistance = (candidate.lat - point.lat) ** 2 + (candidate.lon - point.lon) ** 2;
        const closestDistance = (closest.lat - point.lat) ** 2 + (closest.lon - point.lon) ** 2;
        return candidateDistance < closestDistance ? candidateIndex : closestIndex;
      }, 0);
    }
    const mappedPoint = mappedPoints[Math.max(index, 0)] ?? mappedPoints[0] ?? { x: 0, y: 0 };
    return { event, ...mappedPoint };
  });
}

function humanizeEventType(eventType: string) {
  return eventType
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function eventShortLabel(eventType: string) {
  return humanizeEventType(eventType).slice(0, 1).toUpperCase();
}

function eventTooltip(event: DrivingEvent) {
  const occurredAt = event.occurred_at ?? event.created_at;
  return `${humanizeEventType(event.event_type)} - value ${Math.round(event.value ?? 0)} at ${new Date(occurredAt ?? Date.now()).toLocaleString()}`;
}

function eventToneColor(eventType: string) {
  const normalized = eventType.toLowerCase();
  if (normalized.includes("brak")) {
    return "#FF9B7A";
  }
  if (normalized.includes("turn")) {
    return "#7DD3FC";
  }
  if (normalized.includes("unstable")) {
    return "#C7F36B";
  }
  return "#F7C873";
}

const styles = StyleSheet.create({
  routeCanvasShell: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  statusBanner: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 4,
  },
  statusTitle: {
    fontSize: type.caption,
    fontWeight: "800",
  },
  statusText: {
    fontSize: type.caption,
    lineHeight: 18,
  },
  routeCanvas: {
    position: "relative",
    overflow: "hidden",
    borderRadius: radius.sm,
    backgroundColor: "rgba(26, 62, 103, 0.08)",
  },
  routeSegment: {
    position: "absolute",
    height: 3,
    borderRadius: 999,
  },
  routePoint: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 999,
    borderWidth: 2,
  },
  eventBadge: {
    position: "absolute",
    width: 16,
    height: 16,
    borderRadius: 999,
    borderWidth: 2,
  },
  currentPulse: {
    position: "absolute",
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(34,197,94,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  currentDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    shadowColor: "#000000",
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  routeLegend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  routeLegendText: {
    fontSize: type.caption,
    fontWeight: "700",
  },
  leafletHost: {
    overflow: "hidden",
    borderRadius: radius.md,
  },
});
