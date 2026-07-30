import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type HardwareKey =
  | 'mic'
  | 'speaker'
  | 'camera'
  | 'torch'
  | 'internet'
  | 'bluetooth'
  | 'usb'
  | 'battery'
  | 'led'
  | 'buzzer'
  | 'motors';

export type HardwareStatus = 'unknown' | 'ok' | 'error' | 'testing';

export interface ArinSettings {
  termuxUrl: string;
  offlineMode: boolean;
  cloudFallback: boolean;
}

const DEFAULT_SETTINGS: ArinSettings = {
  termuxUrl: 'http://localhost:8080',
  offlineMode: true,
  cloudFallback: false,
};

const DEFAULT_HW: Record<HardwareKey, HardwareStatus> = {
  mic: 'unknown',
  speaker: 'unknown',
  camera: 'unknown',
  torch: 'unknown',
  internet: 'unknown',
  bluetooth: 'unknown',
  usb: 'unknown',
  battery: 'unknown',
  led: 'unknown',
  buzzer: 'unknown',
  motors: 'unknown',
};

export interface ConversationMessage {
  id: string;
  role: 'user' | 'arin';
  text: string;
  timestamp: number;
  isAction?: boolean;
}

interface ArinContextValue {
  isLocked: boolean;
  isListening: boolean;
  hardwareStatus: Record<HardwareKey, HardwareStatus>;
  hardwareErrors: Partial<Record<HardwareKey, string>>;
  aiModelStatus: 'offline' | 'connecting' | 'online' | 'error';
  settings: ArinSettings;
  registeredFaces: number;
  registeredVoices: number;
  conversation: ConversationMessage[];
  // Actions
  unlock: () => void;
  lock: () => void;
  activateWakeWord: () => void;
  setHardwareStatus: (key: HardwareKey, status: HardwareStatus, error?: string) => void;
  setAiModelStatus: (s: ArinContextValue['aiModelStatus']) => void;
  updateSettings: (partial: Partial<ArinSettings>) => Promise<void>;
  addFace: () => Promise<void>;
  addVoice: () => Promise<void>;
  checkAiConnection: () => Promise<boolean>;
  addMessage: (msg: Omit<ConversationMessage, 'id'>) => void;
  clearConversation: () => void;
}

const Ctx = createContext<ArinContextValue | null>(null);

export function ArinProvider({ children }: { children: React.ReactNode }) {
  const [isLocked, setIsLocked] = useState(true);
  const [isListening, setIsListening] = useState(true);
  const [hwStatus, setHwStatus] =
    useState<Record<HardwareKey, HardwareStatus>>(DEFAULT_HW);
  const [hwErrors, setHwErrors] = useState<Partial<Record<HardwareKey, string>>>({});
  const [aiModelStatus, setAiModelStatusState] =
    useState<ArinContextValue['aiModelStatus']>('offline');
  const [settings, setSettings] = useState<ArinSettings>(DEFAULT_SETTINGS);
  const [registeredFaces, setRegisteredFaces] = useState(0);
  const [registeredVoices, setRegisteredVoices] = useState(0);
  const [conversation, setConversation] = useState<ConversationMessage[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [s, f, v] = await Promise.all([
          AsyncStorage.getItem('arin:settings'),
          AsyncStorage.getItem('arin:faces'),
          AsyncStorage.getItem('arin:voices'),
        ]);
        if (s) setSettings(JSON.parse(s) as ArinSettings);
        if (f) setRegisteredFaces(parseInt(f, 10));
        if (v) setRegisteredVoices(parseInt(v, 10));
      } catch {}
    })();
  }, []);

  const unlock = useCallback(() => {
    setIsLocked(false);
    setIsListening(false);
  }, []);

  const lock = useCallback(() => {
    setIsLocked(true);
    setIsListening(true);
  }, []);

  const activateWakeWord = useCallback(() => setIsListening(false), []);

  const setHardwareStatus = useCallback(
    (key: HardwareKey, status: HardwareStatus, error?: string) => {
      setHwStatus(p => ({ ...p, [key]: status }));
      if (error) {
        setHwErrors(p => ({ ...p, [key]: error }));
      } else {
        setHwErrors(p => {
          const n = { ...p };
          delete n[key];
          return n;
        });
      }
    },
    [],
  );

  const setAiModelStatus = useCallback(
    (s: ArinContextValue['aiModelStatus']) => setAiModelStatusState(s),
    [],
  );

  const updateSettings = useCallback(async (partial: Partial<ArinSettings>) => {
    setSettings(prev => {
      const next = { ...prev, ...partial };
      AsyncStorage.setItem('arin:settings', JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const addFace = useCallback(async () => {
    const n = registeredFaces + 1;
    setRegisteredFaces(n);
    await AsyncStorage.setItem('arin:faces', String(n));
  }, [registeredFaces]);

  const addVoice = useCallback(async () => {
    const n = registeredVoices + 1;
    setRegisteredVoices(n);
    await AsyncStorage.setItem('arin:voices', String(n));
  }, [registeredVoices]);

  const checkAiConnection = useCallback(async (): Promise<boolean> => {
    setAiModelStatusState('connecting');
    try {
      const res = await fetch(`${settings.termuxUrl}/health`, {
        signal: AbortSignal.timeout(3000),
      });
      const ok = res.ok;
      setAiModelStatusState(ok ? 'online' : 'error');
      return ok;
    } catch {
      setAiModelStatusState('error');
      return false;
    }
  }, [settings.termuxUrl]);

  const addMessage = useCallback((msg: Omit<ConversationMessage, 'id'>) => {
    const id = Date.now().toString() + Math.random().toString(36).slice(2, 7);
    setConversation(p => [{ ...msg, id }, ...p]);
  }, []);

  const clearConversation = useCallback(() => setConversation([]), []);

  return (
    <Ctx.Provider
      value={{
        isLocked,
        isListening,
        hardwareStatus: hwStatus,
        hardwareErrors: hwErrors,
        aiModelStatus,
        settings,
        registeredFaces,
        registeredVoices,
        conversation,
        unlock,
        lock,
        activateWakeWord,
        setHardwareStatus,
        setAiModelStatus,
        updateSettings,
        addFace,
        addVoice,
        checkAiConnection,
        addMessage,
        clearConversation,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useArin() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useArin must be used within ArinProvider');
  return ctx;
}
