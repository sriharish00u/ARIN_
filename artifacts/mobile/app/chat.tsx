import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useColors } from '@/hooks/useColors';
import { useArin, ConversationMessage } from '@/context/ArinContext';
import { ChatMessage } from '@/components/ChatMessage';
import { sendToAI } from '@/services/termux';

type RecordingState = 'idle' | 'recording' | 'processing';

function MicButton({
  state,
  onPress,
  color,
  bg,
}: {
  state: RecordingState;
  onPress: () => void;
  color: string;
  bg: string;
}) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const handlePress = () => {
    scale.value = withSpring(0.9, { damping: 10 }, () => { scale.value = withSpring(1); });
    onPress();
  };
  const isIdle = state === 'idle';
  return (
    <Animated.View style={style}>
      <TouchableOpacity
        onPress={handlePress}
        disabled={state === 'processing'}
        activeOpacity={0.85}
        style={[
          styles.micBtn,
          {
            backgroundColor: isIdle ? bg : `${color}30`,
            borderColor: isIdle ? 'transparent' : color,
            borderWidth: 2,
            opacity: state === 'processing' ? 0.6 : 1,
          },
        ]}
      >
        {state === 'processing' ? (
          <ActivityIndicator color={color} />
        ) : (
          <Ionicons
            name={state === 'recording' ? 'stop' : 'mic'}
            size={26}
            color={state === 'idle' ? '#ffffff' : color}
          />
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function ChatScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { conversation, addMessage, settings, aiModelStatus, checkAiConnection } = useArin();
  const [recState, setRecState] = useState<RecordingState>('idle');
  const [inputText, setInputText] = useState('');
  const recordingRef = useRef(false);

  const simulateSTT = async (): Promise<string> => {
    // Simulated STT — returns a demonstration prompt
    await new Promise(r => setTimeout(r, 1800));
    const demos = [
      'What is your status?',
      'Move forward one meter',
      'What can you see?',
      'Turn the LED on',
      'Where am I?',
      'Buzz once',
    ];
    return demos[Math.floor(Math.random() * demos.length)];
  };

  const handleRecord = async () => {
    if (recState === 'recording') {
      recordingRef.current = false;
      setRecState('processing');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      try {
        const userText = await simulateSTT();
        addMessage({ role: 'user', text: userText, timestamp: Date.now() });
        await processMessage(userText);
      } catch (e) {
        addMessage({ role: 'arin', text: 'Sorry, I had trouble processing that.', timestamp: Date.now() });
      }
      setRecState('idle');
    } else if (recState === 'idle') {
      recordingRef.current = true;
      setRecState('recording');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const processMessage = async (text: string) => {
    if (settings.offlineMode) {
      // Offline fallback response
      await new Promise(r => setTimeout(r, 800));
      const offline = offlineRespond(text);
      addMessage({ role: 'arin', text: offline.text, timestamp: Date.now(), isAction: offline.isAction });
      return;
    }
    try {
      const isConnected = aiModelStatus === 'online' || await checkAiConnection();
      if (!isConnected) throw new Error('AI offline');
      const response = await sendToAI(text, settings.termuxUrl, AbortSignal.timeout(10000));
      addMessage({ role: 'arin', text: response.text, timestamp: Date.now(), isAction: response.isAction });
    } catch {
      const fallback = offlineRespond(text);
      addMessage({ role: 'arin', text: fallback.text, timestamp: Date.now(), isAction: fallback.isAction });
    }
  };

  const topPad = Platform.OS === 'web' ? 87 : insets.top + 12;
  const botPad = Platform.OS === 'web' ? 34 : insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={0}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color={colors.mutedForeground} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Ionicons name="hardware-chip" size={16} color={colors.primary} />
            <Text style={[styles.headerTitle, { color: colors.foreground }]}>ARIN</Text>
          </View>
          <View style={[styles.modeBadge, {
            backgroundColor: settings.offlineMode ? `${colors.mutedForeground}18` : `${colors.success}18`,
            borderColor: settings.offlineMode ? `${colors.mutedForeground}40` : `${colors.success}40`,
          }]}>
            <View style={[styles.modeDot, {
              backgroundColor: settings.offlineMode ? colors.mutedForeground : colors.success,
            }]} />
            <Text style={[styles.modeText, {
              color: settings.offlineMode ? colors.mutedForeground : colors.success,
            }]}>
              {settings.offlineMode ? 'OFFLINE' : 'ONLINE'}
            </Text>
          </View>
        </View>

        {/* Messages */}
        {conversation.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="chatbubbles-outline" size={44} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.mutedForeground }]}>
              Tap the mic to speak
            </Text>
            <Text style={[styles.emptySub, { color: `${colors.mutedForeground}80` }]}>
              Commands and questions go through STT → AI → response
            </Text>
          </View>
        ) : (
          <FlatList
            data={conversation}
            keyExtractor={m => m.id}
            renderItem={({ item }) => <ChatMessage message={item} />}
            inverted
            style={{ flex: 1 }}
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
            scrollEnabled={conversation.length > 0}
          />
        )}

        {/* Input bar */}
        <View style={[styles.inputBar, { borderTopColor: colors.border, paddingBottom: botPad + 16 }]}>
          {recState === 'recording' && (
            <View style={styles.recordingIndicator}>
              <View style={[styles.recDot, { backgroundColor: colors.destructive }]} />
              <Text style={[styles.recText, { color: colors.destructive }]}>RECORDING</Text>
            </View>
          )}
          <View style={styles.inputRow}>
            <View style={styles.inputMeta}>
              <Text style={[styles.inputHint, { color: colors.mutedForeground }]}>
                {recState === 'idle'
                  ? 'Hold to record, tap to toggle'
                  : recState === 'recording'
                    ? 'Tap to stop recording'
                    : 'Processing...'}
              </Text>
            </View>
            <MicButton
              state={recState}
              onPress={handleRecord}
              color={colors.primary}
              bg={colors.primary}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function offlineRespond(text: string): { text: string; isAction: boolean } {
  const lower = text.toLowerCase();
  if (lower.includes('status'))  return { text: 'All systems nominal. Running in offline mode — Termux bridge not active.', isAction: false };
  if (lower.includes('forward')) return { text: 'Moving forward one meter.', isAction: true };
  if (lower.includes('led on'))  return { text: 'LED activated.', isAction: true };
  if (lower.includes('led off')) return { text: 'LED deactivated.', isAction: true };
  if (lower.includes('buzz') || lower.includes('beep')) return { text: 'Sending buzzer command.', isAction: true };
  if (lower.includes('see') || lower.includes('look')) return { text: 'Camera feed processing... (vision module offline)', isAction: false };
  if (lower.includes('where'))   return { text: 'Location service available. Enable GPS for whereami functionality.', isAction: false };
  if (lower.includes('turn left')) return { text: 'Rotating left.', isAction: true };
  if (lower.includes('turn right')) return { text: 'Rotating right.', isAction: true };
  return { text: `Running in offline mode. I heard: "${text}". Connect Termux for full AI responses.`, isAction: false };
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  headerCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 4,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  modeDot: { width: 5, height: 5, borderRadius: 3 },
  modeText: {
    fontSize: 9,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
  },
  emptySub: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 20,
  },
  messageList: { paddingTop: 16, paddingBottom: 8 },
  inputBar: {
    paddingTop: 12,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    gap: 8,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: 4,
  },
  recDot: { width: 7, height: 7, borderRadius: 4 },
  recText: { fontSize: 11, fontFamily: 'Inter_700Bold', letterSpacing: 1.5 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputMeta: { flex: 1 },
  inputHint: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  micBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
