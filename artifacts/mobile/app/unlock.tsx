import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useArin } from '@/context/ArinContext';

type Mode = 'face' | 'voice';

function ScanLine({ color }: { color: string }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withRepeat(
      withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [y]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value * 220 }],
  }));
  return (
    <Animated.View
      style={[{ height: 2, backgroundColor: color, opacity: 0.7 }, style]}
    />
  );
}

function WaveBar({ color, index }: { color: string; index: number }) {
  const h = useSharedValue(4);
  useEffect(() => {
    h.value = withRepeat(
      withTiming(4 + Math.random() * 28, {
        duration: 300 + index * 80,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      true,
    );
  }, [h, index]);
  const style = useAnimatedStyle(() => ({ height: h.value }));
  return (
    <Animated.View
      style={[{ width: 3, borderRadius: 2, backgroundColor: color, minHeight: 4 }, style]}
    />
  );
}

export default function UnlockScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { unlock, addFace, addVoice, registeredFaces, registeredVoices } = useArin();
  const [mode, setMode] = useState<Mode>('face');
  const [scanning, setScanning] = useState(false);
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'recording' | 'matched' | 'failed'>('idle');

  const handleFaceScan = async () => {
    if (scanning) return;
    setScanning(true);
    setStatus('scanning');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Simulate face scan (real ML not available in Expo Go)
    await new Promise(r => setTimeout(r, 2200));
    if (registeredFaces > 0) {
      setStatus('matched');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await new Promise(r => setTimeout(r, 600));
      unlock();
      router.replace('/dashboard');
    } else {
      setStatus('failed');
      setScanning(false);
    }
  };

  const handleAddFace = async () => {
    setScanning(true);
    setStatus('scanning');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await new Promise(r => setTimeout(r, 2000));
    await addFace();
    setStatus('matched');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await new Promise(r => setTimeout(r, 600));
    unlock();
    router.replace('/dashboard');
  };

  const handleVoiceRecord = async () => {
    if (recording) return;
    setRecording(true);
    setStatus('recording');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await new Promise(r => setTimeout(r, 2500));
    if (registeredVoices > 0) {
      setStatus('matched');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await new Promise(r => setTimeout(r, 600));
      unlock();
      router.replace('/dashboard');
    } else {
      setStatus('failed');
      setRecording(false);
    }
  };

  const handleAddVoice = async () => {
    setRecording(true);
    setStatus('recording');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await new Promise(r => setTimeout(r, 2500));
    await addVoice();
    setStatus('matched');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await new Promise(r => setTimeout(r, 600));
    unlock();
    router.replace('/dashboard');
  };

  const handleSkip = () => {
    unlock();
    router.replace('/dashboard');
  };

  const topPad = Platform.OS === 'web' ? 87 : insets.top + 16;
  const botPad = Platform.OS === 'web' ? 58 : insets.bottom + 16;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <LinearGradient
        colors={[colors.background, '#040810']}
        style={StyleSheet.absoluteFill}
      />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={colors.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>UNLOCK</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Mode toggle */}
      <View style={[styles.toggle, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {(['face', 'voice'] as Mode[]).map(m => (
          <TouchableOpacity
            key={m}
            onPress={() => setMode(m)}
            style={[
              styles.toggleBtn,
              mode === m && { backgroundColor: colors.primary },
            ]}
          >
            <Ionicons
              name={m === 'face' ? 'scan' : 'mic'}
              size={16}
              color={mode === m ? colors.primaryForeground : colors.mutedForeground}
            />
            <Text
              style={[
                styles.toggleText,
                { color: mode === m ? colors.primaryForeground : colors.mutedForeground },
              ]}
            >
              {m === 'face' ? 'Face' : 'Voice'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <View style={styles.content}>
        {mode === 'face' ? (
          <View style={styles.faceArea}>
            {/* Camera frame */}
            <View style={[styles.cameraFrame, { borderColor: `${colors.primary}60` }]}>
              {/* Corners */}
              {[
                { top: 0, left: 0 },
                { top: 0, right: 0 },
                { bottom: 0, left: 0 },
                { bottom: 0, right: 0 },
              ].map((pos, i) => (
                <View
                  key={i}
                  style={[
                    styles.corner,
                    pos,
                    {
                      borderColor: colors.primary,
                      borderTopWidth: i < 2 ? 2 : 0,
                      borderBottomWidth: i >= 2 ? 2 : 0,
                      borderLeftWidth: i % 2 === 0 ? 2 : 0,
                      borderRightWidth: i % 2 === 1 ? 2 : 0,
                    },
                  ]}
                />
              ))}
              {/* Face oval outline */}
              <View style={[styles.faceOval, { borderColor: `${colors.primary}30` }]} />
              {/* Scan line */}
              {scanning && <ScanLine color={colors.primary} />}
              {/* Status overlay */}
              {status === 'matched' && (
                <View style={StyleSheet.absoluteFill}>
                  <LinearGradient colors={[`${colors.success}40`, `${colors.success}10`]} style={StyleSheet.absoluteFill} />
                  <View style={styles.matchedIcon}>
                    <Ionicons name="checkmark-circle" size={56} color={colors.success} />
                  </View>
                </View>
              )}
            </View>
            <Text style={[styles.scanHint, { color: colors.mutedForeground }]}>
              {status === 'scanning'
                ? 'Scanning face...'
                : status === 'matched'
                  ? 'Identity confirmed'
                  : status === 'failed'
                    ? 'No face registered'
                    : registeredFaces > 0
                      ? 'Position your face in the frame'
                      : 'No face registered yet'}
            </Text>
            <View style={styles.btnRow}>
              {registeredFaces > 0 ? (
                <TouchableOpacity
                  onPress={handleFaceScan}
                  disabled={scanning}
                  style={[styles.primaryBtn, { backgroundColor: colors.primary, opacity: scanning ? 0.6 : 1 }]}
                >
                  <Ionicons name="scan" size={18} color={colors.primaryForeground} />
                  <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>Scan Face</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={handleAddFace}
                  disabled={scanning}
                  style={[styles.primaryBtn, { backgroundColor: colors.primary, opacity: scanning ? 0.6 : 1 }]}
                >
                  <Ionicons name="add-circle" size={18} color={colors.primaryForeground} />
                  <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>Add Face</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.voiceArea}>
            {/* Mic button */}
            <TouchableOpacity
              onPress={recording ? undefined : handleVoiceRecord}
              disabled={recording}
              style={[
                styles.micButton,
                {
                  backgroundColor: recording ? `${colors.primary}20` : colors.card,
                  borderColor: recording ? colors.primary : colors.border,
                },
              ]}
            >
              <Ionicons
                name={recording ? 'radio' : 'mic'}
                size={44}
                color={recording ? colors.primary : colors.mutedForeground}
              />
            </TouchableOpacity>

            {/* Waveform */}
            <View style={styles.waveform}>
              {Array.from({ length: 20 }).map((_, i) =>
                recording ? (
                  <WaveBar key={i} color={colors.primary} index={i} />
                ) : (
                  <View key={i} style={{ width: 3, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
                ),
              )}
            </View>

            <Text style={[styles.scanHint, { color: colors.mutedForeground }]}>
              {status === 'recording'
                ? 'Listening for voice...'
                : status === 'matched'
                  ? 'Voice confirmed'
                  : status === 'failed'
                    ? 'No voice registered'
                    : 'Tap mic to speak'}
            </Text>

            <View style={styles.btnRow}>
              {registeredVoices === 0 && (
                <TouchableOpacity
                  onPress={handleAddVoice}
                  disabled={recording}
                  style={[styles.primaryBtn, { backgroundColor: colors.primary, opacity: recording ? 0.6 : 1 }]}
                >
                  <Ionicons name="add-circle" size={18} color={colors.primaryForeground} />
                  <Text style={[styles.primaryBtnText, { color: colors.primaryForeground }]}>Add Voice</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>

      {/* Skip */}
      <View style={[styles.footer, { paddingBottom: botPad }]}>
        <TouchableOpacity onPress={handleSkip} style={styles.skipBtn}>
          <Text style={[styles.skipText, { color: colors.mutedForeground }]}>DEV: SKIP UNLOCK</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 3,
  },
  toggle: {
    flexDirection: 'row',
    marginHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    marginBottom: 24,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 9,
  },
  toggleText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
  },
  content: { flex: 1, paddingHorizontal: 24 },
  faceArea: { flex: 1, alignItems: 'center', gap: 20 },
  cameraFrame: {
    width: 240,
    height: 280,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#040810',
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 20,
    height: 20,
  },
  faceOval: {
    width: 160,
    height: 200,
    borderRadius: 80,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  matchedIcon: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanHint: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  btnRow: { gap: 12, width: '100%' },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  voiceArea: { flex: 1, alignItems: 'center', gap: 20, justifyContent: 'center' },
  micButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveform: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 40,
  },
  footer: { alignItems: 'center' },
  skipBtn: { paddingVertical: 8, paddingHorizontal: 20 },
  skipText: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
    letterSpacing: 1.5,
  },
});
