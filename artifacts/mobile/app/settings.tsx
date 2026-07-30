import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useArin } from '@/context/ArinContext';
import { checkConnection } from '@/services/termux';

function SectionHeader({ title }: { title: string }) {
  const colors = useColors();
  return (
    <Text style={[styles.sectionHeader, { color: colors.mutedForeground }]}>{title}</Text>
  );
}

function SettingRow({
  icon,
  iconColor,
  label,
  sublabel,
  right,
  onPress,
  borderColor,
}: {
  icon: string;
  iconColor: string;
  label: string;
  sublabel?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  borderColor: string;
}) {
  const colors = useColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      style={[styles.row, { backgroundColor: colors.card, borderColor }]}
    >
      <View style={[styles.rowIcon, { backgroundColor: `${iconColor}18` }]}>
        <Ionicons name={icon as never} size={18} color={iconColor} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, { color: colors.foreground }]}>{label}</Text>
        {sublabel ? (
          <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>{sublabel}</Text>
        ) : null}
      </View>
      {right}
    </TouchableOpacity>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    settings,
    updateSettings,
    checkAiConnection,
    aiModelStatus,
    registeredFaces,
    registeredVoices,
    addFace,
    addVoice,
    clearConversation,
  } = useArin();
  const [termuxUrl, setTermuxUrl] = useState(settings.termuxUrl);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<boolean | null>(null);

  const handleTestConnection = async () => {
    setTestingConnection(true);
    setConnectionResult(null);
    const ok = await checkAiConnection();
    setConnectionResult(ok);
    setTestingConnection(false);
    Haptics.notificationAsync(
      ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
    );
  };

  const handleSaveUrl = () => {
    updateSettings({ termuxUrl });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setConnectionResult(null);
  };

  const handleClearHistory = () => {
    clearConversation();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const topPad = Platform.OS === 'web' ? 87 : insets.top + 12;
  const botPad = Platform.OS === 'web' ? 58 : insets.bottom + 24;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={colors.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>SETTINGS</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: botPad }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Mode */}
        <SectionHeader title="OPERATION MODE" />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow
            icon="cloud-offline"
            iconColor={colors.primary}
            label="Offline Mode"
            sublabel="Use local Termux/llama.cpp only"
            borderColor="transparent"
            right={
              <Switch
                value={settings.offlineMode}
                onValueChange={v => {
                  updateSettings({ offlineMode: v });
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                trackColor={{ false: colors.border, true: `${colors.primary}80` }}
                thumbColor={settings.offlineMode ? colors.primary : colors.mutedForeground}
              />
            }
          />
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
          <SettingRow
            icon="cloud-upload"
            iconColor={colors.accent}
            label="Cloud Fallback"
            sublabel="Allow cloud AI when offline fails"
            borderColor="transparent"
            right={
              <Switch
                value={settings.cloudFallback}
                disabled={settings.offlineMode}
                onValueChange={v => {
                  updateSettings({ cloudFallback: v });
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                trackColor={{ false: colors.border, true: `${colors.accent}80` }}
                thumbColor={settings.cloudFallback ? colors.accent : colors.mutedForeground}
              />
            }
          />
        </View>

        {/* Termux */}
        <SectionHeader title="TERMUX BRIDGE" />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.urlRow}>
            <Ionicons name="server-outline" size={16} color={colors.mutedForeground} />
            <TextInput
              value={termuxUrl}
              onChangeText={setTermuxUrl}
              onBlur={handleSaveUrl}
              style={[styles.urlInput, { color: colors.foreground, borderColor: colors.border }]}
              placeholderTextColor={colors.mutedForeground}
              placeholder="http://localhost:8080"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          </View>
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
          <SettingRow
            icon={
              connectionResult === true ? 'checkmark-circle' :
              connectionResult === false ? 'close-circle' : 'pulse'
            }
            iconColor={
              connectionResult === true ? colors.success :
              connectionResult === false ? colors.destructive : colors.primary
            }
            label={testingConnection ? 'Testing...' : 'Test Connection'}
            sublabel={
              connectionResult === true ? 'Connected to Termux' :
              connectionResult === false ? 'Could not reach endpoint' :
              `Current: ${aiModelStatus}`
            }
            borderColor="transparent"
            onPress={testingConnection ? undefined : handleTestConnection}
          />
        </View>

        {/* Biometrics */}
        <SectionHeader title="BIOMETRICS" />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow
            icon="scan"
            iconColor={colors.info}
            label="Face Recognition"
            sublabel={registeredFaces > 0 ? `${registeredFaces} face(s) registered` : 'No face registered'}
            borderColor="transparent"
            onPress={() => { addFace(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            right={<Ionicons name="add-circle-outline" size={20} color={colors.info} />}
          />
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
          <SettingRow
            icon="mic"
            iconColor={colors.primary}
            label="Voice Recognition"
            sublabel={registeredVoices > 0 ? `${registeredVoices} voice(s) registered` : 'No voice registered'}
            borderColor="transparent"
            onPress={() => { addVoice(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            right={<Ionicons name="add-circle-outline" size={20} color={colors.primary} />}
          />
        </View>

        {/* Data */}
        <SectionHeader title="DATA" />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow
            icon="trash-outline"
            iconColor={colors.destructive}
            label="Clear Conversation"
            sublabel="Delete all chat history"
            borderColor="transparent"
            onPress={handleClearHistory}
          />
        </View>

        {/* About */}
        <SectionHeader title="ABOUT" />
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <SettingRow
            icon="information-circle"
            iconColor={colors.mutedForeground}
            label="ARIN v1.0.0"
            sublabel="Android Robot Intelligence Network"
            borderColor="transparent"
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 3,
  },
  scroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 8,
  },
  sectionHeader: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 2,
    marginTop: 16,
    marginBottom: 2,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: { flex: 1, gap: 2 },
  rowLabel: {
    fontSize: 15,
    fontFamily: 'Inter_500Medium',
  },
  rowSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
  separator: {
    height: 1,
    marginLeft: 62,
  },
  urlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  urlInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
});
