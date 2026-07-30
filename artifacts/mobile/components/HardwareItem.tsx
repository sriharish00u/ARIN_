import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { HardwareKey, HardwareStatus } from '@/context/ArinContext';
import { useColors } from '@/hooks/useColors';

type IconFamily = 'Ionicons' | 'MaterialCommunityIcons';

const HW_CONFIG: Record<
  HardwareKey,
  { label: string; icon: string; family: IconFamily; testable: boolean }
> = {
  mic: { label: 'Microphone', icon: 'mic', family: 'Ionicons', testable: true },
  speaker: { label: 'Speaker', icon: 'volume-high', family: 'Ionicons', testable: true },
  camera: { label: 'Camera', icon: 'camera', family: 'Ionicons', testable: true },
  torch: { label: 'Torch', icon: 'flashlight', family: 'Ionicons', testable: true },
  internet: { label: 'Internet', icon: 'wifi', family: 'Ionicons', testable: true },
  bluetooth: { label: 'Bluetooth', icon: 'bluetooth', family: 'Ionicons', testable: true },
  usb: { label: 'USB/Arduino', icon: 'usb', family: 'MaterialCommunityIcons', testable: true },
  battery: { label: 'Battery', icon: 'battery-charging', family: 'Ionicons', testable: true },
  led: { label: 'LED', icon: 'bulb', family: 'Ionicons', testable: true },
  buzzer: { label: 'Buzzer', icon: 'musical-notes', family: 'Ionicons', testable: true },
  motors: { label: 'Motors', icon: 'settings', family: 'Ionicons', testable: true },
};

interface Props {
  hwKey: HardwareKey;
  status: HardwareStatus;
  error?: string;
  onTest: () => void;
  onErrorPress: (error: string) => void;
}

export function HardwareItem({ hwKey, status, error, onTest, onErrorPress }: Props) {
  const colors = useColors();
  const scale = useSharedValue(1);
  const cfg = HW_CONFIG[hwKey];

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    if (status === 'error' && error) {
      onErrorPress(error);
      return;
    }
    scale.value = withSpring(0.94, { damping: 12, stiffness: 300 }, () => {
      scale.value = withSpring(1);
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onTest();
  };

  const statusColor =
    status === 'ok'
      ? colors.success
      : status === 'error'
        ? colors.destructive
        : status === 'testing'
          ? colors.warning
          : colors.mutedForeground;

  const borderColor =
    status === 'ok'
      ? `${colors.success}40`
      : status === 'error'
        ? `${colors.destructive}40`
        : colors.border;

  const IconComponent =
    cfg.family === 'MaterialCommunityIcons' ? MaterialCommunityIcons : Ionicons;

  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.8}
        style={[styles.card, { backgroundColor: colors.card, borderColor }]}
      >
        <View style={[styles.iconWrap, { backgroundColor: `${statusColor}18` }]}>
          <IconComponent
            name={cfg.icon as never}
            size={22}
            color={statusColor}
          />
        </View>
        <Text
          style={[styles.label, { color: colors.foreground }]}
          numberOfLines={1}
        >
          {cfg.label}
        </Text>
        <View style={styles.statusRow}>
          {status === 'testing' ? (
            <ActivityIndicator size="small" color={colors.warning} />
          ) : (
            <View
              style={[styles.dot, { backgroundColor: statusColor }]}
            />
          )}
          <Text style={[styles.statusText, { color: statusColor }]}>
            {status === 'ok'
              ? 'OK'
              : status === 'error'
                ? 'FAIL'
                : status === 'testing'
                  ? 'TEST'
                  : '—'}
          </Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    alignItems: 'center',
    gap: 8,
    minHeight: 110,
    justifyContent: 'center',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
  },
});
