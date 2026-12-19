import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { radius, spacing } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

export type MorphNavItem = { key: string; label: string; icon: string };

type Props = {
  activeKey: string;
  expanded: boolean;
  items: MorphNavItem[];
  primaryItems: MorphNavItem[];
  onNavigate: (key: string) => void;
  onToggle: () => void;
};

export function MorphingNavigation({ activeKey, expanded, items, primaryItems, onNavigate, onToggle }: Props) {
  const colors = useThemeColors();
  const progress = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(progress, { toValue: expanded ? 1 : 0, useNativeDriver: false, damping: 22, stiffness: 190, mass: 0.8 }).start();
  }, [expanded, progress]);

  const height = progress.interpolate({ inputRange: [0, 1], outputRange: [78, 140] });
  const activeItem = items.find((item) => item.key === activeKey);
  const collapsedItems = primaryItems.some((item) => item.key === activeKey) || !activeItem
    ? primaryItems
    : [...primaryItems.slice(0, -1), activeItem];
  const visibleItems = expanded ? items : collapsedItems;
  return (
    <Animated.View style={[styles.shell, { height, backgroundColor: colors.panel, borderColor: colors.line }]} accessibilityRole="tablist">
      <View style={styles.items}>
        {visibleItems.map((item) => {
          const active = activeKey === item.key;
          return <Pressable key={item.key} accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{ selected: active }} onPress={() => onNavigate(item.key)} style={[styles.item, { backgroundColor: active ? colors.accent : "transparent" }]}>
            <NavigationIcon name={item.icon} color={active ? colors.accentStrong : colors.muted} />
          </Pressable>;
        })}
        <Pressable accessibilityRole="button" accessibilityLabel={expanded ? "Collapse navigation" : "Expand navigation"} accessibilityState={{ expanded }} onPress={onToggle} style={[styles.item, styles.toggle, { backgroundColor: expanded ? colors.darkSurface : colors.panelRaised }]}>
          <NavigationIcon name={expanded ? "close" : "more"} color={expanded ? colors.lime : colors.accentStrong} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shell: { overflow: "hidden", borderTopWidth: 1, paddingHorizontal: spacing.sm, paddingTop: spacing.xs, paddingBottom: spacing.md },
  items: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: spacing.xs },
  item: { width: "22%", minHeight: 56, borderRadius: radius.md, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.xs },
  toggle: { backgroundColor: "transparent" },
});

function NavigationIcon({ name, color }: { name: string; color: string }) {
  const common = { stroke: color, strokeWidth: 1.9, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return <Svg width={25} height={25} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {name === "home" ? <><Path {...common} d="m3 10 9-7 9 7M5.5 9v12h13V9M9 21v-7h6v7" /></>
      : name === "drive" ? <><Path {...common} d="M12 22s7-4.3 7-12a7 7 0 1 0-14 0c0 7.7 7 12 7 12Z" /><Circle {...common} cx="12" cy="10" r="2.4" /></>
      : name === "results" ? <><Path {...common} d="M4 19.5h16M6.5 16V11m5.5 5V6m5.5 10V9" /><Path {...common} d="m5 8 5-3 5 2 4-4" /></>
      : name === "trips" ? <><Circle {...common} cx="12" cy="12" r="9" /><Path {...common} d="M12 7v5l3.5 2" /></>
      : name === "drivers" ? <><Circle {...common} cx="9" cy="8" r="3.3" /><Path {...common} d="M3 20v-1.2A5.8 5.8 0 0 1 8.8 13h.4a5.8 5.8 0 0 1 5.8 5.8V20M16 5.2a3.3 3.3 0 0 1 0 6.4m1.4 2a5.7 5.7 0 0 1 3.6 5.2V20" /></>
      : name === "review" ? <><Path {...common} d="M8 4H6a2 2 0 0 0-2 2v14h16V6a2 2 0 0 0-2-2h-2M9 4a3 3 0 0 1 6 0v2H9V4Z" /><Path {...common} d="m8 14 2.5 2.5L16 11" /></>
      : name === "partners" ? <><Path {...common} d="m10 13.5 4-4M8.5 15l-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0M15.5 9l1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0" /></>
      : name === "settings" ? <><Circle {...common} cx="12" cy="12" r="3.2" /><Path {...common} d="M12 2.8v2.1m0 14.2v2.1M2.8 12h2.1m14.2 0h2.1M5.5 5.5 7 7m10 10 1.5 1.5M18.5 5.5 17 7M7 17l-1.5 1.5" /></>
      : name === "close" ? <Path {...common} d="m6 6 12 12M18 6 6 18" />
      : <><Circle cx="5" cy="12" r="1.2" fill={color} /><Circle cx="12" cy="12" r="1.2" fill={color} /><Circle cx="19" cy="12" r="1.2" fill={color} /></>}
  </Svg>;
}
