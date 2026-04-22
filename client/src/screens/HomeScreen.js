import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList, ActivityIndicator } from 'react-native';
import { colors, spacing, borderRadius, typography } from '../theme';
import { listTantrumEvents } from '../services/api';

export default function HomeScreen({ navigation, route }) {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);

  async function refresh() {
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
    const unsub = navigation.addListener('focus', refresh);
    return unsub;
  }, [navigation]);

  const lastSavedId = route?.params?.lastSavedEventId;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Tap to capture what happened.</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('Record')}
        style={({ pressed }) => [styles.primaryButton, pressed && { opacity: 0.92 }]}
      >
        <Text style={styles.primaryButtonText}>TAP TO RECORD</Text>
      </Pressable>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent</Text>
        <Pressable onPress={() => navigation.navigate('Insights')} style={styles.linkButton}>
          <Text style={styles.linkText}>Insights</Text>
        </Pressable>
      </View>

      {lastSavedId ? <Text style={styles.hint}>Saved.</Text> : null}

      {loading ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => navigation.navigate('Reflection', { tantrumEventId: item.id })}
              style={({ pressed }) => [styles.eventRow, pressed && { opacity: 0.92 }]}
            >
              <View>
                <Text style={styles.eventTime}>{new Date(item.recordedAt).toLocaleString()}</Text>
                <Text style={styles.eventMeta}>{Math.round(item.durationSeconds || 0)}s</Text>
              </View>
              <Text style={styles.eventCta}>Reflect</Text>
            </Pressable>
          )}
          ListEmptyComponent={<Text style={styles.empty}>No events yet.</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.base,
  },
  title: {
    fontFamily: typography.fontFamily.bodyBold,
    fontSize: 18,
    color: colors.textPrimary,
    marginBottom: spacing.base,
  },
  primaryButton: {
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontFamily: typography.fontFamily.bodyBold,
    fontSize: 18,
    letterSpacing: 0.8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontFamily: typography.fontFamily.bodyBold,
    fontSize: 14,
    color: colors.textSecondary,
  },
  linkButton: {
    minHeight: 56,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  linkText: {
    color: colors.primaryDark,
    fontFamily: typography.fontFamily.bodyBold,
  },
  hint: {
    color: colors.secondaryDark,
    marginBottom: spacing.sm,
  },
  eventRow: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 56,
  },
  eventTime: {
    fontFamily: typography.fontFamily.bodyBold,
    color: colors.textPrimary,
  },
  eventMeta: {
    marginTop: 2,
    fontFamily: typography.fontFamily.body,
    color: colors.textSecondary,
  },
  eventCta: {
    color: colors.primary,
    fontFamily: typography.fontFamily.bodyBold,
  },
  empty: {
    marginTop: 12,
    color: colors.textSecondary,
  },
});

