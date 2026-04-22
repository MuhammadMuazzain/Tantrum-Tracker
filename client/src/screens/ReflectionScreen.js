import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import { colors, spacing, borderRadius, typography } from '../theme';
import { submitReflection } from '../services/api';

const CHILD_STATE_OPTIONS = ['Tired', 'Hungry', 'Overstimulated', 'Transition', 'Pain/Illness', 'Unknown'];

function Chip({ label, selected, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && { opacity: 0.92 },
      ]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export default function ReflectionScreen({ navigation, route }) {
  const tantrumEventId = route?.params?.tantrumEventId;
  const [step, setStep] = useState(0);
  const [q1, setQ1] = useState('');
  const [q2, setQ2] = useState('');
  const [q3, setQ3] = useState([]);
  const [q4, setQ4] = useState(null); // 😰😐🙂
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const steps = useMemo(
    () => [
      { title: 'What do you think triggered this?', type: 'text' },
      { title: 'How did it end / what helped?', type: 'text' },
      { title: "How was your child’s state beforehand?", type: 'chips' },
      { title: 'How were you feeling?', type: 'emoji' },
    ],
    []
  );

  async function onSubmit() {
    if (!tantrumEventId) return;
    setSubmitting(true);
    try {
      await submitReflection({
        tantrumEventId,
        q1_trigger: q1,
        q2_aftermath: q2,
        q3_child_state: q3,
        q4_parent_response: q4,
        child_state_tags: q3,
      });
      setDone(true);
    } finally {
      setSubmitting(false);
    }
  }

  function toggleQ3(label) {
    setQ3((prev) => (prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]));
  }

  if (done) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Thank you.</Text>
          <Text style={styles.cardBody}>Your reflection helps spot patterns over time.</Text>
          <Pressable
            onPress={() => navigation.navigate('Home')}
            style={({ pressed }) => [styles.primaryButton, pressed && { opacity: 0.92 }]}
          >
            <Text style={styles.primaryButtonText}>DONE</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const current = steps[step];

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.stepText}>{`Question ${step + 1} of 4`}</Text>
        <Text style={styles.cardTitle}>{current.title}</Text>

        {current.type === 'text' ? (
          <TextInput
            value={step === 0 ? q1 : q2}
            onChangeText={step === 0 ? setQ1 : setQ2}
            placeholder="Type a few words…"
            placeholderTextColor={colors.textLight}
            style={styles.input}
            multiline
          />
        ) : null}

        {current.type === 'chips' ? (
          <View style={styles.chipsWrap}>
            {CHILD_STATE_OPTIONS.map((label) => (
              <Chip key={label} label={label} selected={q3.includes(label)} onPress={() => toggleQ3(label)} />
            ))}
          </View>
        ) : null}

        {current.type === 'emoji' ? (
          <View style={styles.emojiRow}>
            {['😰', '😐', '🙂'].map((e) => (
              <Pressable
                key={e}
                onPress={() => setQ4(e)}
                style={({ pressed }) => [
                  styles.emojiBtn,
                  q4 === e && styles.emojiBtnSelected,
                  pressed && { opacity: 0.92 },
                ]}
              >
                <Text style={styles.emoji}>{e}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.navRow}>
          <Pressable
            onPress={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0 || submitting}
            style={({ pressed }) => [
              styles.secondaryButton,
              (step === 0 || submitting) && { opacity: 0.5 },
              pressed && { opacity: 0.92 },
            ]}
          >
            <Text style={styles.secondaryButtonText}>BACK</Text>
          </Pressable>

          {step < 3 ? (
            <Pressable
              onPress={() => setStep((s) => Math.min(3, s + 1))}
              disabled={submitting}
              style={({ pressed }) => [styles.primaryButton, pressed && { opacity: 0.92 }]}
            >
              <Text style={styles.primaryButtonText}>NEXT</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={onSubmit}
              disabled={submitting}
              style={({ pressed }) => [styles.primaryButton, pressed && { opacity: 0.92 }]}
            >
              <Text style={styles.primaryButtonText}>{submitting ? 'SAVING…' : 'SUBMIT'}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.base,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
  },
  stepText: {
    color: colors.textSecondary,
    fontFamily: typography.fontFamily.bodyBold,
    marginBottom: spacing.sm,
  },
  cardTitle: {
    fontFamily: typography.fontFamily.heading,
    fontSize: 18,
    color: colors.textPrimary,
    marginBottom: spacing.base,
  },
  cardBody: {
    fontFamily: typography.fontFamily.body,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    fontFamily: typography.fontFamily.body,
    color: colors.textPrimary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    minHeight: 56,
    paddingHorizontal: 14,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamily.bodyBold,
  },
  chipTextSelected: {
    color: colors.textOnPrimary,
  },
  emojiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  emojiBtn: {
    flex: 1,
    minHeight: 56,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiBtnSelected: {
    borderColor: colors.primary,
    backgroundColor: '#EAF2FB',
  },
  emoji: {
    fontSize: 28,
  },
  navRow: {
    marginTop: spacing.lg,
    flexDirection: 'row',
    gap: 10,
  },
  primaryButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontFamily: typography.fontFamily.bodyBold,
    letterSpacing: 0.6,
  },
  secondaryButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: borderRadius.full,
    backgroundColor: '#EAF2FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: colors.primaryDark,
    fontFamily: typography.fontFamily.bodyBold,
    letterSpacing: 0.6,
  },
});

