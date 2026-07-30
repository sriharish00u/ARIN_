import React, { useEffect, useState } from 'react';
import {
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useArin, HardwareKey, HardwareStatus } from '@/context/ArinContext';

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  const colors = useColors();
  return (
    <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.statIcon, { backgroundColor: `${color}18` }]}>{icon}</View>
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

function ActionCard({
  icon,
  title,
  subtitle,
  color,
  onPress,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  color: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      style={[styles.actionCard, { backgroundColor: colors.card, borderColor: `${color}30` }]}
    >
      <LinearGradient
        colors={[`${color}18`, `${color}05`]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <View style={[styles.actionIconWrap, { backgroundColor: `${color}20` }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.actionTitle, { color: colors.foreground }]}>{title}</Text>
        <Text style={[styles.actionSub, { color: colors.mutedForeground }]}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={color} />
    </TouchableOpacity>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { hardwareStatus, aiModelStatus, checkAiConnection, lock, registeredFaces, registeredVoices, conversation } =
    useArin();
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);

  useEffect(() => {
    checkAiConnection();
    if (Platform.OS !== 'web') {
      import('expo-battery').then(Battery =>
        Battery.getBatteryLevelAsync().then(l => setBatteryLevel(Math.round(l * 100))),
      ).catch(() => {});
    }
  }, []);

  const hwKeys = Object.keys(hardwareStatus) as HardwareKey[];
  const okCount = hwKeys.filter(k => hardwareStatus[k] === 'ok').length;
  const errorCount = hwKeys.filter(k => hardwareStatus[k] === 'error').length;
  const unknownCount = hwKeys.filter(k => hardwareStatus[k] === 'unknown').length;

  const aiStatusColor =
    aiModelStatus === 'online'
      ? colors.success
      : aiModelStatus === 'connecting'
        ? colors.warning
        : aiModelStatus === 'error'
          ? colors.destructive
          : colors.mutedForeground;

  const aiStatusLabel =
    aiModelStatus === 'online'
      ? 'ONLINE'
      : aiModelStatus === 'connecting'
        ? 'CONNECTING'
        : aiModelStatus === 'error'
          ? 'ERROR'
          : 'OFFLINE';

  const handleLock = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    lock();
    router.replace('/lock');
  };

  const topPad = Platform.OS === 'web' ? 87 : insets.top + 12;
  const botPad = Platform.OS === 'web' ? 58 : insets.bottom + 16;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <Ionicons name="hardware-chip" size={20} color={colors.primary} />
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>ARIN</Text>
          <View style={[styles.aiDot, { backgroundColor: aiStatusColor }]} />
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => router.push('/settings')} hitSlop={12}>
            <Ionicons name="settings-outline" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLock} hitSlop={12}>
            <Ionicons name="lock-closed-outline" size={22} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scroll, { paddingBottom: botPad + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* System Stats */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>SYSTEM</Text>
          <View style={styles.statsRow}>
            <StatCard
              icon={<Ionicons name="battery-charging" size={18} color={colors.success} />}
              label="Battery"
              value={batteryLevel !== null ? `${batteryLevel}%` : '—'}
              color={colors.success}
            />
            <StatCard
              icon={<Ionicons name="wifi" size={18} color={colors.info} />}
              label="Network"
              value={hardwareStatus.internet === 'ok' ? 'ON' : '—'}
              color={colors.info}
            />
            <StatCard
              icon={<Ionicons name="hardware-chip" size={18} color={aiStatusColor} />}
              label="AI Model"
              value={aiStatusLabel}
              color={aiStatusColor}
            />
            <StatCard
              icon={<Ionicons name="person" size={18} color={colors.primary} />}
              label="Identities"
              value={String(registeredFaces + registeredVoices)}
              color={colors.primary}
            />
          </View>
        </View>

        {/* Hardware summary */}
        <View style={[styles.hwBanner, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.hwBannerLeft}>
            <Text style={[styles.hwBannerTitle, { color: colors.foreground }]}>Hardware</Text>
            <Text style={[styles.hwBannerSub, { color: colors.mutedForeground }]}>
              {unknownCount === hwKeys.length
                ? 'Not tested — run diagnostics'
                : `${okCount} OK · ${errorCount} failed · ${unknownCount} untested`}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/hardware')}
            style={[styles.hwBtn, { backgroundColor: `${colors.primary}15`, borderColor: `${colors.primary}40` }]}
          >
            <Ionicons name="pulse" size={14} color={colors.primary} />
            <Text style={[styles.hwBtnText, { color: colors.primary }]}>TEST</Text>
          </TouchableOpacity>
        </View>

        {/* Enrollment */}
        {(registeredFaces === 0 || registeredVoices === 0) && (
          <View style={[styles.enrollBanner, { backgroundColor: `${colors.warning}12`, borderColor: `${colors.warning}30` }]}>
            <Ionicons name="warning-outline" size={16} color={colors.warning} />
            <Text style={[styles.enrollText, { color: colors.warning }]}>
              {registeredFaces === 0 && registeredVoices === 0
                ? 'No face or voice registered — add biometrics in unlock settings'
                : registeredFaces === 0
                  ? 'No face registered — tap to add'
                  : 'No voice registered — tap to add'}
            </Text>
            <TouchableOpacity onPress={() => router.push('/unlock')}>
              <Ionicons name="add-circle-outline" size={20} color={colors.warning} />
            </TouchableOpacity>
          </View>
        )}

        {/* Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>QUICK ACCESS</Text>
          <View style={styles.actionList}>
            <ActionCard
              icon={<Ionicons name="chatbubble-ellipses" size={22} color={colors.primary} />}
              title="Talk to Arin"
              subtitle={`${conversation.length} messages · ${aiModelStatus === 'online' ? 'AI online' : 'offline mode'}`}
              color={colors.primary}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/chat');
              }}
            />
            <ActionCard
              icon={<MaterialCommunityIcons name="robot-industrial" size={22} color={colors.accent} />}
              title="Hardware Tests"
              subtitle={`${okCount} passing · ${errorCount} failures`}
              color={colors.accent}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/hardware');
              }}
            />
            <ActionCard
              icon={<Ionicons name="settings" size={22} color={colors.mutedForeground} />}
              title="Settings"
              subtitle="Mode · Termux · Biometrics"
              color={colors.mutedForeground}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/settings');
              }}
            />
          </View>
        </View>

        {/* Recent conversation preview */}
        {conversation.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>LAST EXCHANGE</Text>
            <View style={[styles.recentMsg, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.recentText, { color: colors.foreground }]} numberOfLines={2}>
                {conversation[0]?.text}
              </Text>
              <Text style={[styles.recentRole, { color: colors.mutedForeground }]}>
                {conversation[0]?.role === 'arin' ? 'ARIN' : 'YOU'}
              </Text>
            </View>
          </View>
        )}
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
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 4,
  },
  aiDot: { width: 7, height: 7, borderRadius: 4, marginLeft: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  scroll: { paddingHorizontal: 20, gap: 20 },
  section: { gap: 10 },
  sectionLabel: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.5,
  },
  statLabel: {
    fontSize: 9,
    fontFamily: 'Inter_500Medium',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  hwBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  hwBannerLeft: { flex: 1, gap: 3 },
  hwBannerTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  hwBannerSub: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  hwBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  hwBtnText: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
  },
  enrollBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  enrollText: {
    flex: 1,
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  actionList: { gap: 10 },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
  },
  actionIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTitle: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
  actionSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  recentMsg: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  recentText: {
    flex: 1,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
  },
  recentRole: {
    fontSize: 9,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
    paddingTop: 2,
  },
});
