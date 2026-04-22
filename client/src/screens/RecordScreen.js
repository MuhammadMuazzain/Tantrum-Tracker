import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Animated, Alert } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { colors, spacing, borderRadius, typography } from '../theme';
import { createTantrumEvent } from '../services/api';

function Waveform({ running }) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!running) {
      anim.stopAnimation();
      anim.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 450, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [running, anim]);

  const bars = useMemo(() => new Array(14).fill(0).map((_, i) => i), []);
  return (
    <View style={styles.waveRow}>
      {bars.map((i) => {
        const base = 10 + (i % 5) * 4;
        const scaleY = anim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.2] });
        return (
          <Animated.View
            key={i}
            style={[
              styles.waveBar,
              { height: base, transform: [{ scaleY }], opacity: running ? 1 : 0.25 },
            ]}
          />
        );
      })}
    </View>
  );
}

export default function RecordScreen({ navigation }) {
  const recordingRef = useRef(null);
  const [isRecording, setIsRecording] = useState(false);
  const [saving, setSaving] = useState(false);
  const [startedAt, setStartedAt] = useState(null);

  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isRecording) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isRecording, pulse]);

  const pulseScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.05] });

  async function ensurePermission() {
    const perm = await Audio.getPermissionsAsync();
    if (perm.granted) return true;
    const req = await Audio.requestPermissionsAsync();
    return req.granted;
  }

  async function startRecording() {
    const ok = await ensurePermission();
    if (!ok) {
      Alert.alert('Microphone permission needed', 'Please enable microphone access to record.');
      return;
    }

    await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });

    const recording = new Audio.Recording();
    await recording.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
    await recording.startAsync();

    recordingRef.current = recording;
    setStartedAt(Date.now());
    setIsRecording(true);
  }

  async function stopRecording() {
    const recording = recordingRef.current;
    if (!recording) return;

    setIsRecording(false);
    setSaving(true);

    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      if (!uri) throw new Error('No audio URI');

      const info = await FileSystem.getInfoAsync(uri);
      if (!info.exists) throw new Error('Audio file missing');

      const durationSeconds = startedAt ? Math.max(1, Math.round((Date.now() - startedAt) / 1000)) : 0;

      const formData = new FormData();
      formData.append('audio', {
        uri,
        name: 'tantrum.m4a',
        type: 'audio/m4a',
      });
      formData.append('durationSeconds', String(durationSeconds));

      const resp = await createTantrumEvent({ formData });
      const id = resp?.tantrumEvent?.id;

      setSaving(false);
      navigation.navigate('Home', { lastSavedEventId: id || null });
    } catch (e) {
      setSaving(false);
      Alert.alert('Could not save', e.message || 'Please try again.');
    } finally {
      recordingRef.current = null;
      setStartedAt(null);
    }
  }

  async function onPress() {
    if (saving) return;
    if (isRecording) return stopRecording();
    return startRecording();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.subtitle}>{saving ? 'Saving…' : isRecording ? 'Recording…' : 'Ready'}</Text>

      <Waveform running={isRecording} />

      <Animated.View style={{ transform: [{ scale: isRecording ? pulseScale : 1 }] }}>
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => [
            styles.bigButton,
            isRecording && styles.bigButtonRecording,
            pressed && { opacity: 0.92 },
          ]}
        >
          <Text style={styles.bigButtonText}>{isRecording ? 'TAP TO STOP' : 'TAP TO RECORD'}</Text>
        </Pressable>
      </Animated.View>

      {saving ? <ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} /> : null}
      <Text style={styles.helper}>No forms. Just tap.</Text>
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
  subtitle: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontFamily: typography.fontFamily.bodyBold,
    marginBottom: spacing.md,
  },
  bigButton: {
    height: 72,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigButtonRecording: {
    backgroundColor: colors.secondary,
  },
  bigButtonText: {
    color: colors.textOnPrimary,
    fontFamily: typography.fontFamily.bodyBold,
    fontSize: 20,
    letterSpacing: 0.8,
  },
  waveRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'flex-end',
    gap: 6,
    height: 54,
    marginBottom: spacing.xl,
  },
  waveBar: {
    width: 6,
    borderRadius: 6,
    backgroundColor: colors.primaryDark,
  },
  helper: {
    marginTop: spacing.lg,
    textAlign: 'center',
    color: colors.textSecondary,
    fontFamily: typography.fontFamily.body,
  },
});

