import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { Card } from "../components/Card";
import { AnimatedScoreRing } from "../components/AnimatedScoreRing";
import { MetricTile } from "../components/MetricTile";
import { Reveal } from "../components/Motion";
import { PrimaryButton } from "../components/PrimaryButton";
import { StatusPill } from "../components/StatusPill";
import { TextField } from "../components/TextField";
import { useI18n } from "../i18n";
import * as api from "../lib/api";
import { formatConfidence, formatDateTime, formatPercent, normalizedRiskLevel, riskTone, titleCase } from "../lib/format";
import { useApp } from "../state/AppContext";
import type { TripScoreFeedbackCategory } from "../types/api";
import { fontFamily, radius, spacing, type } from "../theme/tokens";
import { useThemeColors } from "../theme/useTheme";

export function ResultsScreen() {
  const colors = useThemeColors();
  const { t, translateDynamic } = useI18n();
  const { width } = useWindowDimensions();
  const { apiBaseUrl, busy, latestResult, reviewItems, retryFinalizeTrip, session } = useApp();
  const isWide = width >= 980;
  const isAdmin = Boolean(session?.user.is_admin);
  const reviewFallback = reviewItems[0];
  const result = latestResult ?? reviewFallback;
  const resultTripId = result?.trip_id ?? null;
  const hasResult = Boolean(result);
  const score = result?.score ?? null;
  const confidence = result?.confidence;
  const riskLevel = result?.risk_level;
  const reasons = result?.reasons ?? [];
  const events = latestResult ? latestResult.events ?? [] : reviewFallback?.generated_events ?? [];
  const [showAllReasons, setShowAllReasons] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [expandedEvents, setExpandedEvents] = useState<Array<string | number>>([]);
  const [learnMoreVisible, setLearnMoreVisible] = useState(false);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [feedbackCategory, setFeedbackCategory] = useState<TripScoreFeedbackCategory>("score_inaccurate");
  const [feedbackNotes, setFeedbackNotes] = useState("");
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(Boolean(result?.score_feedback_submitted_at));
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const visibleReasons = showAllReasons ? reasons : reasons.slice(0, 3);
  const sortedEvents = events.slice().sort((a: any, b: any) => new Date(a.occurred_at || a.created_at || 0).getTime() - new Date(b.occurred_at || b.created_at || 0).getTime());
  const visibleEvents = showAllEvents ? sortedEvents : sortedEvents.slice(0, 3);
  const scoreTitle = typeof score !== "number"
    ? t("results_no_score_title")
    : score >= 80
      ? t("results_steady_title")
      : score >= 55
        ? t("results_mixed_title")
        : t("results_attention_title");
  const scoreHelp = typeof score !== "number"
    ? t("results_no_score_help")
    : score >= 80
      ? t("results_steady_help")
      : score >= 55
        ? t("results_mixed_help")
        : t("results_attention_help");
  const resultTone = typeof score !== "number" ? "neutral" : score >= 80 ? "good" : score >= 55 ? "warn" : "bad";
  const processedAt = latestResult?.processing_timestamp ?? reviewFallback?.processed_at;
  const eventCount = events.length;
  const signalsLabel = eventCount === 1 ? t("results_one_signal") : t("results_signals_count", { count: eventCount });
  const canSendFeedback = !isAdmin && Boolean(resultTripId && typeof score === "number" && session?.token.access_token);
  const feedbackOptions: Array<{ value: TripScoreFeedbackCategory; label: string }> = [
    { value: "score_inaccurate", label: t("score_feedback_score_inaccurate") },
    { value: "event_inaccurate", label: t("score_feedback_event_inaccurate") },
    { value: "missing_context", label: t("score_feedback_missing_context") },
    { value: "other", label: t("score_feedback_other") },
  ];

  useEffect(() => {
    setFeedbackSent(Boolean(result?.score_feedback_submitted_at));
  }, [result?.score_feedback_submitted_at, resultTripId]);

  async function sendScoreFeedback() {
    const token = session?.token.access_token;
    if (!resultTripId || !token) {
      setFeedbackError(t("score_feedback_error"));
      return;
    }

    setFeedbackSubmitting(true);
    setFeedbackError(null);
    try {
      await api.submitTripScoreFeedback(apiBaseUrl, token, resultTripId, feedbackCategory, feedbackNotes);
      setFeedbackSent(true);
      setFeedbackVisible(false);
      setFeedbackNotes("");
    } catch (error) {
      setFeedbackError(error instanceof Error ? error.message : t("score_feedback_error"));
    } finally {
      setFeedbackSubmitting(false);
    }
  }

  return (
    <View style={styles.root}>
      <Card delay={100} style={styles.heroCard}>
        <View style={[styles.heroGlow, { backgroundColor: resultTone === "good" ? colors.lowRisk : resultTone === "warn" ? colors.caution : resultTone === "bad" ? colors.highRisk : colors.accentStrong }]} />
        <Reveal delay={20}>
          <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("results_quick_read")}</Text>
        </Reveal>
        <View style={[styles.summaryRow, isWide ? styles.summaryRowWide : null]}>
          <Reveal delay={90}>
            <AnimatedScoreRing score={score} size={168} caption={t("score_out_of_100")} />
          </Reveal>
          <Reveal delay={150} style={styles.summaryBody}>
            <Text style={[styles.heading, { color: colors.heading }]}>{scoreTitle}</Text>
            <View style={styles.badgeRow}>
              <StatusPill
                label={translateDynamic(titleCase(normalizedRiskLevel(riskLevel)))}
                tone={riskTone(riskLevel)}
              />
              {eventCount > 0 ? <StatusPill label={signalsLabel} tone="neutral" /> : null}
            </View>
            <Text style={[styles.copy, { color: colors.text }]}>{scoreHelp}</Text>
            <Text style={[styles.scoreMeaning, { color: colors.muted }]}>{t("results_score_scale")}</Text>
            <Pressable
              onPress={() => setLearnMoreVisible(true)}
              style={styles.learnMoreButton}
              accessibilityRole="button"
            >
              <Text style={[styles.learnMoreText, { color: colors.accentStrong }]}>{t("score_learn_more")}  ↗</Text>
            </Pressable>
            {canSendFeedback && !feedbackSent ? (
              <View style={[styles.feedbackPrompt, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
                <Text style={[styles.feedbackPromptText, { color: colors.text }]}>{t("score_feedback_not_satisfied")}</Text>
                <PrimaryButton
                  label={t("score_feedback_button")}
                  onPress={() => { setFeedbackError(null); setFeedbackVisible(true); }}
                  variant="secondary"
                />
              </View>
            ) : feedbackSent ? (
              <Text style={[styles.feedbackSuccess, { color: colors.lowRisk }]}>{t("score_feedback_sent")}</Text>
            ) : null}
            {resultTripId && latestResult && typeof score !== "number" ? (
              <PrimaryButton
                label={t("finalize_again")}
                onPress={() => void retryFinalizeTrip(resultTripId)}
                loading={busy}
                variant="secondary"
              />
            ) : null}
          </Reveal>
        </View>

        {isAdmin ? (
          <View style={[styles.metricsRow, !isWide ? styles.metricsStack : null]}>
            <MetricTile label={t("probability")} value={formatPercent(result?.risk_probability)} />
            <MetricTile label={t("confidence")} value={formatConfidence(confidence)} />
            <MetricTile label={t("processed")} value={processedAt ? formatDateTime(processedAt) : "--"} />
          </View>
        ) : null}
      </Card>

      {hasResult ? (
        <>
      <Card delay={180}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleBlock}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("top_reasons")}</Text>
            <Text style={[styles.sectionTitle, { color: colors.heading }]}>{t("results_show_reasons")}</Text>
          </View>
          {reasons.length > 3 ? (
            <Pressable onPress={() => setShowAllReasons((value) => !value)} accessibilityRole="button">
              <Text style={[styles.actionText, { color: colors.accentStrong }]}>{showAllReasons ? t("results_hide_reasons") : t("more")}</Text>
            </Pressable>
          ) : null}
        </View>
        {visibleReasons.map((reason: string, index: number) => (
          <View key={`${reason}-${index}`} style={[styles.reasonRow, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
            <View style={[styles.reasonDot, { backgroundColor: colors.accentStrong }]} />
            <Text style={[styles.reasonText, { color: colors.text }]}>{translateDynamic(reason)}</Text>
          </View>
        ))}
        {!reasons.length ? <Text style={[styles.copy, { color: colors.muted }]}>{t("no_reasons_yet")}</Text> : null}
      </Card>

      <Card delay={260}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleBlock}>
            <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("generated_events")}</Text>
            <Text style={[styles.sectionTitle, { color: colors.heading }]}>
              {eventCount ? signalsLabel : t("generated_events_empty")}
            </Text>
          </View>
          {eventCount > 3 ? (
            <Pressable onPress={() => setShowAllEvents((value) => !value)} accessibilityRole="button">
              <Text style={[styles.actionText, { color: colors.accentStrong }]}>{showAllEvents ? t("results_hide_events") : t("results_show_events")}</Text>
            </Pressable>
          ) : null}
        </View>
        {visibleEvents.length ? (
          visibleEvents.map((event: any, index: number) => {
            const eventKey = event.id ?? `${event.event_type}-${index}`;
            const expanded = expandedEvents.includes(eventKey);
            return <View key={eventKey} style={[styles.eventRow, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
              <View style={[styles.eventMarker, { backgroundColor: event.severity === "high" ? colors.highRisk : colors.accentStrong }]} />
              <View style={styles.eventText}>
                <Text style={[styles.eventTitle, { color: colors.heading }]}>
                  {translateDynamic(titleCase(String(event.event_type || "Driving event").replace(/_/g, " ")))}
                </Text>
                <Text style={[styles.eventMeta, { color: colors.muted }]}>
                  {event.occurred_at || event.created_at ? formatDateTime(event.occurred_at || event.created_at) : "--"}
                  {event.value != null ? ` · ${Math.abs(Number(event.value)).toFixed(1)}` : ""}
                </Text>
                {expanded && event.lat != null && event.lon != null ? <Text style={[styles.eventMeta, { color: colors.muted }]}>{event.lat.toFixed(5)}, {event.lon.toFixed(5)}</Text> : null}
              </View>
              {event.lat != null && event.lon != null ? <Pressable accessibilityRole="button" onPress={() => setExpandedEvents((current) => expanded ? current.filter((id) => id !== eventKey) : [...current, eventKey])}><Text style={[styles.actionText, { color: colors.accentStrong }]}>{expanded ? t("hide_location") : t("show_location")}</Text></Pressable> : null}
            </View>
          })
        ) : (
          <Text style={[styles.copy, { color: colors.muted }]}>{t("results_no_signals")}</Text>
        )}
      </Card>
        </>
      ) : null}

      {isAdmin && hasResult ? (
        <Card delay={340}>
          <Text style={[styles.eyebrow, { color: colors.muted }]}>{t("admin_review_context")}</Text>
          <Text style={[styles.copy, { color: colors.muted }]}>{t("admin_review_context_help")}</Text>
          <View style={[styles.metricsRow, !isWide ? styles.metricsStack : null]}>
            <MetricTile label={t("admin_model_version")} value={latestResult?.model_version ?? reviewFallback?.model_version ?? "--"} />
            <MetricTile label={t("admin_feature_version")} value={latestResult?.feature_version ?? reviewFallback?.feature_version ?? "--"} />
            <MetricTile label={t("model_influence")} value={formatPercent(latestResult?.ml_blend_weight ?? reviewFallback?.ml_blend_weight)} />
          </View>
          {typeof reviewFallback?.review_disagrees_with_prediction === "boolean" ? (
            <StatusPill
              label={reviewFallback.review_disagrees_with_prediction ? t("admin_review_differs") : t("admin_review_agrees")}
              tone={reviewFallback.review_disagrees_with_prediction ? "warn" : "good"}
            />
          ) : (
            <StatusPill label={t("admin_review_pending")} tone="neutral" />
          )}
        </Card>
      ) : null}

      <Modal visible={learnMoreVisible} transparent animationType="fade" onRequestClose={() => setLearnMoreVisible(false)}>
        <View style={styles.modalScrim}>
          <View style={[styles.modalCard, { backgroundColor: colors.panel, borderColor: colors.line }]}>
            <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.heading }]}>{t("score_learn_more_title")}</Text>
                <Pressable onPress={() => setLearnMoreVisible(false)} accessibilityRole="button" accessibilityLabel={t("close")}>
                  <Text style={[styles.modalClose, { color: colors.muted }]}>×</Text>
                </Pressable>
              </View>
              <Text style={[styles.modalCopy, { color: colors.text }]}>{t("score_learn_more_intro")}</Text>
              <View style={[styles.learnSection, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
                <Text style={[styles.eventTitle, { color: colors.heading }]}>{t("score_learn_more_scale_title")}</Text>
                <Text style={[styles.modalCopy, { color: colors.muted }]}>{t("score_learn_more_scale_body")}</Text>
              </View>
              <View style={[styles.learnSection, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
                <Text style={[styles.eventTitle, { color: colors.heading }]}>{t("score_learn_more_signals_title")}</Text>
                <Text style={[styles.modalCopy, { color: colors.muted }]}>{t("score_learn_more_signals_body")}</Text>
              </View>
              <View style={[styles.learnSection, { backgroundColor: colors.panelRaised, borderColor: colors.line }]}>
                <Text style={[styles.eventTitle, { color: colors.heading }]}>{t("score_learn_more_feedback_title")}</Text>
                <Text style={[styles.modalCopy, { color: colors.muted }]}>{t("score_learn_more_feedback_body")}</Text>
              </View>
              <PrimaryButton label={t("close")} onPress={() => setLearnMoreVisible(false)} variant="secondary" />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={feedbackVisible} transparent animationType="fade" onRequestClose={() => setFeedbackVisible(false)}>
        <View style={styles.modalScrim}>
          <View style={[styles.modalCard, { backgroundColor: colors.panel, borderColor: colors.line }]}>
            <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.heading }]}>{t("score_feedback_title")}</Text>
                <Pressable onPress={() => setFeedbackVisible(false)} accessibilityRole="button" accessibilityLabel={t("close")}>
                  <Text style={[styles.modalClose, { color: colors.muted }]}>×</Text>
                </Pressable>
              </View>
              <Text style={[styles.modalCopy, { color: colors.muted }]}>{t("score_feedback_intro")}</Text>
              <Text style={[styles.feedbackLabel, { color: colors.heading }]}>{t("score_feedback_category")}</Text>
              {feedbackOptions.map((option) => {
                const selected = feedbackCategory === option.value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => setFeedbackCategory(option.value)}
                    style={[
                      styles.feedbackOption,
                      { backgroundColor: selected ? colors.glow : colors.panelRaised, borderColor: selected ? colors.accentStrong : colors.line },
                    ]}
                  >
                    <View style={[styles.radioOuter, { borderColor: selected ? colors.accentStrong : colors.muted }]}>
                      {selected ? <View style={[styles.radioInner, { backgroundColor: colors.accentStrong }]} /> : null}
                    </View>
                    <Text style={[styles.feedbackOptionText, { color: colors.text }]}>{option.label}</Text>
                  </Pressable>
                );
              })}
              <TextField
                label={t("score_feedback_notes")}
                value={feedbackNotes}
                onChangeText={(value) => setFeedbackNotes(value.slice(0, 1000))}
                placeholder={t("score_feedback_placeholder")}
                multiline
                autoCapitalize="sentences"
              />
              {feedbackError ? <Text accessibilityRole="alert" style={[styles.feedbackError, { color: colors.danger }]}>{feedbackError}</Text> : null}
              <PrimaryButton
                label={t("score_feedback_send")}
                onPress={() => void sendScoreFeedback()}
                loading={feedbackSubmitting}
                disabled={feedbackSubmitting}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing.lg,
    maxWidth: 1120,
    width: "100%",
    alignSelf: "center",
  },
  heroCard: {
    padding: spacing.xl,
  },
  heroGlow: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    right: -112,
    top: -118,
    opacity: 0.1,
  },
  learnMoreButton: {
    alignSelf: "flex-start",
    paddingVertical: spacing.xs,
  },
  learnMoreText: {
    fontSize: type.caption,
    fontFamily: fontFamily.heading,
    fontWeight: "700",
  },
  feedbackPrompt: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    flexWrap: "wrap",
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  feedbackPromptText: {
    flex: 1,
    fontSize: type.caption,
    fontFamily: fontFamily.body,
  },
  feedbackSuccess: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
    lineHeight: 18,
  },
  modalScrim: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.md,
    backgroundColor: "rgba(3,12,22,0.72)",
  },
  modalCard: {
    width: "100%",
    maxWidth: 520,
    maxHeight: "88%",
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: "hidden",
  },
  modalContent: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  modalTitle: {
    flex: 1,
    fontSize: type.title,
    fontWeight: "800",
    fontFamily: fontFamily.heading,
  },
  modalClose: {
    fontSize: 28,
    lineHeight: 32,
    paddingHorizontal: spacing.xs,
  },
  modalCopy: {
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 22,
  },
  learnSection: {
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  feedbackLabel: {
    fontSize: type.caption,
    fontFamily: fontFamily.heading,
    fontWeight: "700",
  },
  feedbackOption: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  feedbackOptionText: {
    flex: 1,
    fontSize: type.body,
    fontFamily: fontFamily.body,
  },
  feedbackError: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
    lineHeight: 18,
  },
  eyebrow: {
    fontSize: type.micro,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    letterSpacing: 0.8,
    textTransform: "uppercase"
  },
  summaryRow: {
    gap: spacing.lg,
    alignItems: "center"
  },
  summaryRowWide: {
    flexDirection: "row"
  },
  summaryBody: {
    flex: 1,
    gap: spacing.md
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  sectionTitleBlock: {
    flex: 1,
    gap: spacing.xs,
  },
  sectionTitle: {
    fontSize: type.section,
    fontWeight: "800",
    fontFamily: fontFamily.heading,
  },
  actionText: {
    fontSize: type.caption,
    fontWeight: "700",
    fontFamily: fontFamily.heading,
    paddingVertical: spacing.xs,
  },
  heading: {
    fontSize: type.title,
    fontWeight: "800",
    fontFamily: fontFamily.heading
  },
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  copy: {
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 22
  },
  scoreMeaning: {
    fontSize: type.caption,
    fontFamily: fontFamily.body,
    lineHeight: 20,
  },
  metricsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  metricsStack: {
    flexDirection: "column"
  },
  reasonRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md
  },
  reasonDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    marginTop: 7,
  },
  reasonText: {
    fontSize: type.body,
    fontFamily: fontFamily.body,
    lineHeight: 22
  },
  eventRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    padding: spacing.md
  },
  eventMarker: {
    width: 9,
    height: 9,
    borderRadius: radius.pill,
  },
  eventText: {
    flex: 1,
    gap: spacing.xs
  },
  eventTitle: {
    fontSize: type.body,
    fontWeight: "700",
    fontFamily: fontFamily.heading
  },
  eventMeta: {
    fontSize: type.caption,
    fontFamily: fontFamily.body
  }
});
