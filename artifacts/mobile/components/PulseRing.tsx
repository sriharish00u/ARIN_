import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

interface Props {
  size: number;
  color: string;
  delay?: number;
  duration?: number;
}

/** A single expanding + fading ring — compose multiple for layered pulse */
export function PulseRing({ size, color, delay = 0, duration = 2400 }: Props) {
  const scale = useSharedValue(0.6);
  const opacity = useSharedValue(0.8);

  useEffect(() => {
    const start = () => {
      scale.value = withRepeat(
        withSequence(
          withTiming(0.6, { duration: 0 }),
          withTiming(1.0, { duration, easing: Easing.out(Easing.ease) }),
        ),
        -1,
        false,
      );
      opacity.value = withRepeat(
        withSequence(
          withTiming(0.7, { duration: 0 }),
          withTiming(0, { duration, easing: Easing.out(Easing.ease) }),
        ),
        -1,
        false,
      );
    };
    const timer = setTimeout(start, delay);
    return () => clearTimeout(timer);
  }, [delay, duration, opacity, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.ring,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: color,
        },
        animStyle,
      ]}
    />
  );
}

export function PulseRingGroup({
  size,
  color,
  count = 3,
}: {
  size: number;
  color: string;
  count?: number;
}) {
  return (
    <View style={styles.group}>
      {Array.from({ length: count }).map((_, i) => (
        <PulseRing
          key={i}
          size={size}
          color={color}
          delay={i * (2400 / count)}
          duration={2400}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  group: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
