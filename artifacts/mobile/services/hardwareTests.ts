/**
 * Hardware diagnostic tests
 * Each function checks a single hardware capability and resolves with ok/error + message.
 */
import { Platform } from 'react-native';

export interface TestResult {
  ok: boolean;
  message: string;
}

export async function testMic(): Promise<TestResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Mic test not available on web' };
  }
  try {
    const { Audio } = await import('expo-av');
    const { status } = await Audio.requestPermissionsAsync();
    if (status !== 'granted') {
      return { ok: false, message: 'Microphone permission denied' };
    }
    return { ok: true, message: 'Microphone accessible' };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}

export async function testCamera(): Promise<TestResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Camera test not available on web' };
  }
  try {
    const { Camera } = await import('expo-camera');
    const { status } = await Camera.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      return { ok: false, message: 'Camera permission denied' };
    }
    return { ok: true, message: 'Camera accessible' };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}

export async function testInternet(): Promise<TestResult> {
  try {
    const { Network } = await import('expo-network');
    const state = await Network.getNetworkStateAsync();
    if (!state.isConnected) {
      return { ok: false, message: 'No network connection' };
    }
    return { ok: true, message: state.isInternetReachable ? 'Internet reachable' : 'Connected (no internet)' };
  } catch {
    // Fallback: try fetch
    try {
      await fetch('https://1.1.1.1', { signal: AbortSignal.timeout(3000) });
      return { ok: true, message: 'Internet reachable' };
    } catch {
      return { ok: false, message: 'Internet unreachable' };
    }
  }
}

export async function testBattery(): Promise<TestResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Battery API not available on web' };
  }
  try {
    const Battery = await import('expo-battery');
    const level = await Battery.getBatteryLevelAsync();
    const pct = Math.round(level * 100);
    if (level < 0) return { ok: false, message: 'Battery sensor unavailable' };
    return { ok: true, message: `Battery at ${pct}%` };
  } catch (e) {
    return { ok: false, message: `Battery check failed: ${String(e)}` };
  }
}

export async function testTorch(): Promise<TestResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Torch not available on web' };
  }
  try {
    const { Camera } = await import('expo-camera');
    const { status } = await Camera.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      return { ok: false, message: 'Camera permission required for torch' };
    }
    return { ok: true, message: 'Torch available (requires camera permission)' };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}

export async function testSpeaker(): Promise<TestResult> {
  try {
    const { Audio } = await import('expo-av');
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });
    return { ok: true, message: 'Audio output configured' };
  } catch (e) {
    return { ok: false, message: String(e) };
  }
}

export async function testBluetooth(): Promise<TestResult> {
  if (Platform.OS === 'web') {
    return { ok: false, message: 'Bluetooth not available on web' };
  }
  // Bluetooth status requires a native module not available in Expo Go
  return { ok: false, message: 'Bluetooth scan requires a dev build (native module)' };
}

export async function testUSB(termuxUrl: string): Promise<TestResult> {
  try {
    const res = await fetch(`${termuxUrl}/arduino/ping`, {
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) return { ok: true, message: 'Arduino USB bridge connected' };
    return { ok: false, message: `Bridge responded with ${res.status}` };
  } catch {
    return { ok: false, message: 'Arduino USB bridge unreachable' };
  }
}

export async function testArduinoComponent(
  component: 'led' | 'buzzer' | 'motors',
  termuxUrl: string,
): Promise<TestResult> {
  const commands: Record<string, string> = {
    led: 'LED_TEST',
    buzzer: 'BUZZ_ONCE',
    motors: 'MOTOR_TEST',
  };
  try {
    const res = await fetch(`${termuxUrl}/arduino`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ command: commands[component] }),
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) return { ok: true, message: `${component} test command sent` };
    return { ok: false, message: `Command failed (${res.status})` };
  } catch {
    return { ok: false, message: 'Arduino USB bridge unreachable' };
  }
}
