import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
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
import { useColors } from '@/hooks/useColors';
import { useArin } from '@/context/ArinContext';
import { PulseRingGroup } from '@/components/PulseRing';

function BlinkDot({ color }: { color: string }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.2, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }, style]} />;
}

export default function LockScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { activateWakeWord } = useArin();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const handleWake = () => {
    activateWakeWord();
    router.push('/unlock');
  };

  const timeStr = time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const dateStr = time.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <LinearGradient
        colors={[colors.background, '#040810']}
        style={StyleSheet.absoluteFill}
      />

      {/* Time */}
      <View style={[styles.topInfo, { paddingTop: insets.top + 20, ...(Platform.OS === 'web' ? { paddingTop: 87 } : {}) }]}>
        <Text style={[styles.clock, { color: colors.foreground }]}>{timeStr}</Text>
        <Text style={[styles.date, { color: colors.mutedForeground }]}>{dateStr}</Text>
      </View>

      {/* Center pulse + logo */}
      <View style={styles.center}>
        <View style={styles.pulseContainer}>
          <PulseRingGroup size={260} color={colors.primary} count={3} />
          <Pressable onPress={handleWake} style={styles.logoButton}>
            <View style={[styles.logoCircle, { borderColor: `${colors.primary}50`, backgroundColor: `${colors.primary}10` }]}>
              <Ionicons name="hardware-chip" size={40} color={colors.primary} />
            </View>
          </Pressable>
        </View>

        <View style={styles.statusRow}>
          <BlinkDot color={colors.primary} />
          <Text style={[styles.statusText, { color: colors.primary }]}>LISTENING</Text>
        </View>
        <Text style={[styles.hint, { color: colors.mutedForeground }]}>
          Say "Hey Arin" or tap to activate
        </Text>
      </View>

      {/* Bottom */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24, ...(Platform.OS === 'web' ? { paddingBottom: 58 } : {}) }]}>
        <Pressable onPress={handleWake} style={styles.devSkip}>
          <Text style={[styles.devText, { color: colors.mutedForeground }]}>DEV: SKIP WAKE WORD</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topInfo: {
    alignItems: 'center',
    gap: 4,
  },
  clock: {
    fontSize: 56,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -2,
  },
  date: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  pulseContainer: {
    width: 260,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoButton: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 3,
  },
  hint: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    letterSpacing: 0.3,
  },
  bottom: {
    alignItems: 'center',
  },
  devSkip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  devText: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
    letterSpacing: 1.5,
  },
});
