import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Alert } from 'react-native';
import { BarChart } from 'react-native-chart-kit';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { encode as encodeBase64 } from 'base64-arraybuffer';
import { colors, spacing, borderRadius, typography } from '../theme';
import { generateReportPdf, listTantrumEvents } from '../services/api';

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export default function InsightsScreen() {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);
  const [generating, setGenerating] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const data = await listTantrumEvents();
      setEvents(data?.tantrumEvents || []);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const metrics = useMemo(() => {
    const now = new Date();
    const today = startOfDay(now);
    const dayMs = 86400000;

    const thisWeekStart = new Date(today.getTime() - 6 * dayMs);
    const lastWeekStart = new Date(today.getTime() - 13 * dayMs);
    const lastWeekEnd = new Date(today.getTime() - 7 * dayMs);

    const thisWeek = events.filter((e) => new Date(e.recordedAt) >= thisWeekStart);
    const lastWeek = events.filter((e) => {
      const t = new Date(e.recordedAt);
      return t >= lastWeekStart && t < lastWeekEnd;
    });

    const counts7 = Array.from({ length: 7 }, () => 0);
    for (const e of thisWeek) {
      const idx = Math.min(6, Math.max(0, Math.floor((startOfDay(new Date(e.recordedAt)) - thisWeekStart) / dayMs)));
      counts7[idx] += 1;
    }

    return {
      thisWeekCount: thisWeek.length,
      lastWeekCount: lastWeek.length,
      counts7,
    };
  }, [events]);

  async function onGenerateReport() {
    setGenerating(true);
    try {
      const bytes = await generateReportPdf();
      const b64 = encodeBase64(bytes);
      const path = `${FileSystem.cacheDirectory}tantrumtracker-report.pdf`;
      await FileSystem.writeAsStringAsync(path, b64, { encoding: FileSystem.EncodingType.Base64 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, { mimeType: 'application/pdf' });
      } else {
        Alert.alert('Report generated', `Saved to: ${path}`);
      }
    } catch (e) {
      Alert.alert('Could not generate report', e.message || 'Try again.');
    } finally {
      setGenerating(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const delta = metrics.thisWeekCount - metrics.lastWeekCount;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>This week</Text>
        <Text style={styles.bigNumber}>{metrics.thisWeekCount}</Text>
        <Text style={styles.subText}>
          Last week: {metrics.lastWeekCount} {delta === 0 ? '• same' : delta > 0 ? `• +${delta}` : `• ${delta}`}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>7-day chart</Text>
        <BarChart
          data={{
            labels: ['-6', '-5', '-4', '-3', '-2', '-1', 'Today'],
            datasets: [{ data: metrics.counts7 }],
          }}
          width={340}
          height={220}
          fromZero
          chartConfig={{
            backgroundGradientFrom: '#FFFFFF',
            backgroundGradientTo: '#FFFFFF',
            decimalPlaces: 0,
            color: () => colors.primary,
            labelColor: () => colors.textSecondary,
            propsForBackgroundLines: { stroke: '#EEF2F7' },
          }}
          style={{ borderRadius: borderRadius.lg, marginTop: 10 }}
        />
      </View>

      <Pressable
        onPress={onGenerateReport}
        disabled={generating}
        style={({ pressed }) => [
          styles.primaryButton,
          generating && { opacity: 0.6 },
          pressed && { opacity: 0.92 },
        ]}
      >
        <Text style={styles.primaryButtonText}>{generating ? 'GENERATING…' : 'GENERATE REPORT'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.base },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.base,
  },
  cardTitle: { fontFamily: typography.fontFamily.bodyBold, color: colors.textSecondary },
  bigNumber: { fontFamily: typography.fontFamily.heading, fontSize: 44, color: colors.textPrimary, marginTop: 6 },
  subText: { marginTop: 4, fontFamily: typography.fontFamily.body, color: colors.textSecondary },
  primaryButton: {
    minHeight: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  primaryButtonText: { color: colors.textOnPrimary, fontFamily: typography.fontFamily.bodyBold, letterSpacing: 0.8 },
});

