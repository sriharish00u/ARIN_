import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { ConversationMessage } from '@/context/ArinContext';
import { useColors } from '@/hooks/useColors';

interface Props {
  message: ConversationMessage;
}

export function ChatMessage({ message }: Props) {
  const colors = useColors();
  const isArin = message.role === 'arin';

  const time = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Animated.View
      entering={FadeInDown.duration(200).springify()}
      style={[styles.row, isArin ? styles.arinRow : styles.userRow]}
    >
      {isArin && (
        <View style={[styles.avatar, { backgroundColor: colors.cyanDim }]}>
          <Ionicons name="hardware-chip" size={14} color={colors.primary} />
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isArin
            ? { backgroundColor: colors.card, borderColor: `${colors.primary}30` }
            : { backgroundColor: colors.secondary, borderColor: 'transparent' },
        ]}
      >
        {message.isAction && (
          <View style={[styles.actionBadge, { backgroundColor: `${colors.orange}20` }]}>
            <Ionicons name="flash" size={10} color={colors.orange} />
            <Text style={[styles.actionText, { color: colors.orange }]}>ACTION</Text>
          </View>
        )}
        <Text
          style={[
            styles.text,
            { color: colors.foreground, fontFamily: isArin ? 'Inter_400Regular' : 'Inter_500Medium' },
          ]}
        >
          {message.text}
        </Text>
        <Text style={[styles.time, { color: colors.mutedForeground }]}>{time}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    marginVertical: 4,
    paddingHorizontal: 16,
    alignItems: 'flex-end',
    gap: 8,
  },
  arinRow: {
    justifyContent: 'flex-start',
  },
  userRow: {
    justifyContent: 'flex-end',
    flexDirection: 'row-reverse',
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginBottom: 2,
  },
  bubble: {
    maxWidth: '78%',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  actionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 2,
  },
  actionText: {
    fontSize: 9,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
  },
  time: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
    textAlign: 'right',
  },
});
