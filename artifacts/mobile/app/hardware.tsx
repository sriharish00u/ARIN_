import React, { useState } from 'react';
import {
  Alert,
  Modal,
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
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useColors } from '@/hooks/useColors';
import { useArin, HardwareKey, HardwareStatus } from '@/context/ArinContext';
import { HardwareItem } from '@/components/HardwareItem';
import {
  testMic,
  testCamera,
  testInternet,
  testBattery,
  testTorch,
  testSpeaker,
  testBluetooth,
  testUSB,
  testArduinoComponent,
} from '@/services/hardwareTests';

const ALL_KEYS: HardwareKey[] = [
  'mic', 'speaker', 'camera', 'torch',
  'internet', 'bluetooth', 'usb', 'battery',
  'led', 'buzzer', 'motors',
];

export default function HardwareScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { hardwareStatus, hardwareErrors, setHardwareStatus, settings } = useArin();
  const [errorModal, setErrorModal] = useState<{ visible: boolean; msg: string }>({
    visible: false, msg: '',
  });
  const [running, setRunning] = useState(false);

  const runTest = async (key: HardwareKey) => {
    setHardwareStatus(key, 'testing');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    let result = { ok: false, message: 'Unknown' };
    try {
      switch (key) {
        case 'mic':      result = await testMic(); break;
        case 'camera':   result = await testCamera(); break;
        case 'internet': result = await testInternet(); break;
        case 'battery':  result = await testBattery(); break;
        case 'torch':    result = await testTorch(); break;
        case 'speaker':  result = await testSpeaker(); break;
        case 'bluetooth': result = await testBluetooth(); break;
        case 'usb':      result = await testUSB(settings.termuxUrl); break;
        case 'led':      result = await testArduinoComponent('led', settings.termuxUrl); break;
        case 'buzzer':   result = await testArduinoComponent('buzzer', settings.termuxUrl); break;
        case 'motors':   result = await testArduinoComponent('motors', settings.termuxUrl); break;
      }
    } catch (e) {
      result = { ok: false, message: String(e) };
    }
    setHardwareStatus(key, result.ok ? 'ok' : 'error', result.ok ? undefined : result.message);
    if (result.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const runAll = async () => {
    if (running) return;
    setRunning(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    for (const key of ALL_KEYS) {
      await runTest(key);
      await new Promise(r => setTimeout(r, 120));
    }
    setRunning(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const okCount = ALL_KEYS.filter(k => hardwareStatus[k] === 'ok').length;
  const errorCount = ALL_KEYS.filter(k => hardwareStatus[k] === 'error').length;

  const topPad = Platform.OS === 'web' ? 87 : insets.top + 12;
  const botPad = Platform.OS === 'web' ? 58 : insets.bottom + 20;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={colors.mutedForeground} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>DIAGNOSTICS</Text>
          {(okCount > 0 || errorCount > 0) && (
            <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
              {okCount}/{ALL_KEYS.length} OK
            </Text>
          )}
        </View>
        <TouchableOpacity
          onPress={runAll}
          disabled={running}
          style={[styles.runAllBtn, { borderColor: colors.primary, opacity: running ? 0.5 : 1 }]}
        >
          <Ionicons name="play" size={12} color={colors.primary} />
          <Text style={[styles.runAllText, { color: colors.primary }]}>ALL</Text>
        </TouchableOpacity>
      </View>

      {/* Status bar */}
      {(okCount > 0 || errorCount > 0) && (
        <View style={[styles.statusBar, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
          <View style={styles.statusSegment}>
            <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
            <Text style={[styles.statusBarText, { color: colors.success }]}>{okCount} PASS</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.statusSegment}>
            <View style={[styles.statusDot, { backgroundColor: colors.destructive }]} />
            <Text style={[styles.statusBarText, { color: colors.destructive }]}>{errorCount} FAIL</Text>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.statusSegment}>
            <View style={[styles.statusDot, { backgroundColor: colors.mutedForeground }]} />
            <Text style={[styles.statusBarText, { color: colors.mutedForeground }]}>
              {ALL_KEYS.length - okCount - errorCount} UNTESTED
            </Text>
          </View>
        </View>
      )}

      <ScrollView
        contentContainerStyle={[styles.grid, { paddingBottom: botPad }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.gridInner}>
          {ALL_KEYS.map(key => (
            <View key={key} style={styles.gridItem}>
              <HardwareItem
                hwKey={key}
                status={hardwareStatus[key]}
                error={hardwareErrors[key]}
                onTest={() => runTest(key)}
                onErrorPress={msg => setErrorModal({ visible: true, msg })}
              />
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Error Modal */}
      <Modal
        visible={errorModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setErrorModal({ visible: false, msg: '' })}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setErrorModal({ visible: false, msg: '' })}
        >
          <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: `${colors.destructive}40` }]}>
            <LinearGradient
              colors={[`${colors.destructive}18`, 'transparent']}
              style={StyleSheet.absoluteFill}
            />
            <View style={[styles.modalIcon, { backgroundColor: `${colors.destructive}20` }]}>
              <Ionicons name="close-circle" size={24} color={colors.destructive} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Error Details</Text>
            <Text style={[styles.modalMsg, { color: colors.mutedForeground }]}>{errorModal.msg}</Text>
            <TouchableOpacity
              onPress={() => setErrorModal({ visible: false, msg: '' })}
              style={[styles.modalClose, { backgroundColor: colors.secondary }]}
            >
              <Text style={[styles.modalCloseText, { color: colors.foreground }]}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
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
  headerCenter: { flex: 1, gap: 2 },
  headerTitle: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 3,
  },
  headerSub: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  runAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  runAllText: {
    fontSize: 11,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
  },
  statusBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  statusSegment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusBarText: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
  },
  divider: { width: 1, marginVertical: 4 },
  grid: { padding: 16 },
  gridInner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridItem: { width: '30%', flexGrow: 1 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
  },
  modalIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
  },
  modalMsg: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    lineHeight: 22,
  },
  modalClose: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 4,
  },
  modalCloseText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
  },
});
