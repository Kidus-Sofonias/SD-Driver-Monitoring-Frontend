import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Card } from "../components/Card";
import { PrimaryButton } from "../components/PrimaryButton";
import { StatusPill } from "../components/StatusPill";
import { TextField } from "../components/TextField";
import * as api from "../lib/api";
import { formatDateTime } from "../lib/format";
import { useApp } from "../state/AppContext";
import { radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";
import type { OrganizationSummary, PartnerKeyCreateResponse, PartnerKeySummary } from "../types/api";

export function AdminPartnersScreen() {
  const colors = useThemeColors();
  const { apiBaseUrl, busy, session } = useApp();
  const [keys, setKeys] = useState<PartnerKeySummary[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [sort, setSort] = useState<"name" | "drivers" | "trips" | "created">("created");
  const [companyName, setCompanyName] = useState("");
  const [companySlug, setCompanySlug] = useState("");
  const [keyName, setKeyName] = useState("primary");
  const [createdKey, setCreatedKey] = useState<PartnerKeyCreateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const token = session?.token.access_token ?? null;

  async function loadKeys() {
    if (!token) return;
    setLoading(true);
    try {
      setKeys(await api.listPartnerKeys(apiBaseUrl, token));
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load partner keys");
    } finally {
      setLoading(false);
    }
  }

  async function loadOrganizations() {
    if (!token) return;
    try {
      const result = await api.listOrganizations(apiBaseUrl, token, {
        search,
        active: statusFilter === "all" ? undefined : statusFilter === "active",
        sort,
      });
      setOrganizations(result);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load companies");
    }
  }

  useEffect(() => {
    void loadKeys();
    void loadOrganizations();
  }, [apiBaseUrl, token, search, sort, statusFilter]);

  async function createKey() {
    if (!token || !companyName.trim() || !companySlug.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const result = await api.createPartnerKey(apiBaseUrl, token, {
        organization_name: companyName.trim(),
        organization_slug: companySlug.trim().toLowerCase(),
        key_name: keyName.trim() || "primary",
      });
      setCreatedKey(result);
      setCompanyName("");
      setCompanySlug("");
      setKeyName("primary");
      await loadKeys();
      await loadOrganizations();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create partner key");
    } finally {
      setSaving(false);
    }
  }

  async function revokeKey(keyId: string) {
    if (!token) return;
    setSaving(true);
    setError(null);
    try {
      await api.revokePartnerKey(apiBaseUrl, token, keyId);
      await loadKeys();
      await loadOrganizations();
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : "Could not revoke partner key");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.root}>
      <Card style={[styles.hero, { backgroundColor: colors.darkSurfaceDeep }]}>
        <Text style={styles.eyebrow}>PARTNER ACCESS</Text>
        <Text style={styles.heroTitle}>Connect a company without moving its database</Text>
        <Text style={styles.heroText}>
          Issue a server-side API key. The company keeps its own driver accounts and sends compact trip summaries to this platform.
        </Text>
      </Card>

      <Card>
        <View style={styles.sectionHeader}>
          <View style={styles.directoryHeading}>
            <Text style={[styles.eyebrowDark, { color: colors.muted }]}>COMPANY NETWORK</Text>
            <Text style={[styles.title, { color: colors.heading }]}>All companies</Text>
            <Text style={[styles.body, { color: colors.muted }]}>Platform-wide view for administrators. Each company remains isolated from the others.</Text>
          </View>
          <Text style={[styles.countLabel, { color: colors.accentStrong }]}>{organizations.length} shown</Text>
        </View>
        <View style={styles.form}>
          <TextField label="Search companies" value={search} onChangeText={setSearch} placeholder="Name or slug" autoCapitalize="none" />
          <View style={styles.filterRow}>
            {(["all", "active", "inactive"] as const).map((value) => (
              <Pressable
                key={value}
                onPress={() => setStatusFilter(value)}
                style={[styles.filterButton, { backgroundColor: statusFilter === value ? colors.lime : colors.panelRaised, borderColor: statusFilter === value ? colors.lime : colors.line }]}
              >
                <Text style={{ color: statusFilter === value ? colors.ink : colors.heading, fontWeight: "800", fontSize: type.caption }}>{value}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.filterRow}>
            {([
              ["created", "Newest"],
              ["name", "Name"],
              ["drivers", "Drivers"],
              ["trips", "Trips"],
            ] as const).map(([value, label]) => (
              <Pressable
                key={value}
                onPress={() => setSort(value)}
                style={[styles.filterButton, { backgroundColor: sort === value ? colors.accent : colors.panelRaised, borderColor: sort === value ? colors.accentStrong : colors.line }]}
              >
                <Text style={{ color: sort === value ? colors.accentStrong : colors.heading, fontWeight: "800", fontSize: type.caption }}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.organizationList}>
          {organizations.map((organization) => (
            <View key={organization.id} style={[styles.organizationRow, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
              <View style={styles.keyCopy}>
                <Text style={[styles.keyName, { color: colors.heading }]}>{organization.name}</Text>
                <Text style={[styles.body, { color: colors.muted }]}>{organization.slug} · created {formatDateTime(organization.created_at)}</Text>
              </View>
              <View style={styles.organizationStats}>
                <Text style={[styles.statValue, { color: colors.heading }]}>{organization.driver_count}</Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>drivers</Text>
                <Text style={[styles.statValue, { color: colors.heading }]}>{organization.trip_count}</Text>
                <Text style={[styles.statLabel, { color: colors.muted }]}>trips</Text>
                <StatusPill label={organization.active ? "Active" : "Inactive"} tone={organization.active ? "good" : "neutral"} />
              </View>
            </View>
          ))}
          {!organizations.length ? <Text style={[styles.body, { color: colors.muted }]}>No companies match these filters.</Text> : null}
        </View>
      </Card>

      <Card>
        <Text style={[styles.eyebrowDark, { color: colors.muted }]}>NEW CONNECTION</Text>
        <Text style={[styles.title, { color: colors.heading }]}>Create company access</Text>
        <Text style={[styles.body, { color: colors.muted }]}>The secret is shown once and cannot be retrieved later.</Text>
        <View style={styles.form}>
          <TextField label="Company name" value={companyName} onChangeText={setCompanyName} placeholder="North Star Logistics" />
          <TextField label="Company slug" value={companySlug} onChangeText={setCompanySlug} placeholder="north-star-logistics" autoCapitalize="none" />
          <TextField label="Key name" value={keyName} onChangeText={setKeyName} placeholder="primary" />
          <PrimaryButton
            label="Create API key"
            onPress={() => void createKey()}
            loading={saving}
            disabled={!companyName.trim() || !companySlug.trim()}
          />
        </View>
      </Card>

      {createdKey ? (
        <Card style={[styles.secretCard, { backgroundColor: colors.panelRaised, borderColor: colors.accentStrong }]}>
          <Text style={[styles.eyebrowDark, { color: colors.accentStrong }]}>STORE THIS NOW</Text>
          <Text style={[styles.title, { color: colors.heading }]}>New API key</Text>
          <Text selectable style={[styles.secret, { color: colors.lime }]}>{createdKey.api_key}</Text>
          <Text style={[styles.body, { color: colors.muted }]}>{createdKey.warning} Keep it in the company backend secret manager, never in a browser or mobile app.</Text>
          <PrimaryButton label="Dismiss secret" onPress={() => setCreatedKey(null)} variant="secondary" />
        </Card>
      ) : null}

      <Card>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={[styles.eyebrowDark, { color: colors.muted }]}>ACCESS INVENTORY</Text>
            <Text style={[styles.title, { color: colors.heading }]}>Company keys</Text>
          </View>
          <PrimaryButton label="Refresh" onPress={() => void loadKeys()} loading={loading} variant="secondary" />
        </View>
        {error ? <Text style={[styles.error, { color: colors.highRisk }]}>{error}</Text> : null}
        {keys.map((key) => (
          <View key={key.id} style={[styles.keyRow, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
            <View style={styles.keyCopy}>
              <Text style={[styles.keyName, { color: colors.heading }]}>{key.name}</Text>
              <Text style={[styles.body, { color: colors.muted }]}>{key.key_prefix}... · created {formatDateTime(key.created_at)}</Text>
              <Text style={[styles.body, { color: colors.muted }]}>{key.last_used_at ? `Last used ${formatDateTime(key.last_used_at)}` : "Not used yet"}</Text>
            </View>
            <View style={styles.keyAction}>
              <StatusPill label={key.active ? "Active" : "Revoked"} tone={key.active ? "good" : "neutral"} />
              {key.active ? <PrimaryButton label="Revoke" onPress={() => void revokeKey(key.id)} loading={saving} variant="danger" /> : null}
            </View>
          </View>
        ))}
        {!loading && keys.length === 0 ? <Text style={[styles.body, { color: colors.muted }]}>No company keys have been created.</Text> : null}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.lg },
  hero: { gap: spacing.md },
  eyebrow: { color: "#9CC5F8", fontSize: type.micro, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  eyebrowDark: { fontSize: type.micro, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  heroTitle: { color: "#F8FBFF", fontSize: 32, lineHeight: 38, fontWeight: "900", maxWidth: 760 },
  heroText: { color: "#D4E1EF", fontSize: type.body, lineHeight: 24, maxWidth: 720 },
  title: { fontSize: type.title, fontWeight: "800", lineHeight: 28 },
  body: { fontSize: type.caption, lineHeight: 19 },
  form: { gap: spacing.sm, marginTop: spacing.md, maxWidth: 620 },
  secretCard: { gap: spacing.sm, borderWidth: 1 },
  secret: { fontSize: type.body, fontWeight: "800", letterSpacing: 0.4, paddingVertical: spacing.sm },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md, marginBottom: spacing.md },
  directoryHeading: { flex: 1, gap: spacing.xs },
  countLabel: { fontSize: type.caption, fontWeight: "800" },
  filterRow: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  filterButton: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  organizationList: { marginTop: spacing.md },
  organizationRow: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md, marginBottom: spacing.sm },
  organizationStats: { flexDirection: "row", alignItems: "center", gap: spacing.xs, flexWrap: "wrap", justifyContent: "flex-end" },
  statValue: { fontSize: type.body, fontWeight: "900" },
  statLabel: { fontSize: type.micro, marginRight: spacing.sm },
  keyRow: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md, marginBottom: spacing.sm },
  keyCopy: { flex: 1, gap: 2 },
  keyName: { fontSize: type.body, fontWeight: "800" },
  keyAction: { alignItems: "flex-end", gap: spacing.sm },
  error: { fontSize: type.caption, fontWeight: "700", marginBottom: spacing.sm },
});
