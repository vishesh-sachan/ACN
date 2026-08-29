import type { ThemeMode } from '@/context/ThemeContext';

export type MonitoredSimSetting = 'ALL' | 'SIM_1' | 'SIM_2';

const KEY_THEME_MODE = '@acn_theme_mode';
const KEY_MONITORED_SIM = '@acn_monitored_sim';
const KEY_LEGAL_CONSENT = '@acn_legal_consent_accepted_v1';

// In-memory cache for instant zero-dependency storage
const memoryStore: Record<string, string> = {
  [KEY_THEME_MODE]: 'dark',
  [KEY_MONITORED_SIM]: 'ALL',
  [KEY_LEGAL_CONSENT]: 'false',
};

async function safeGetItem(key: string): Promise<string | null> {
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    if (AsyncStorage && typeof AsyncStorage.getItem === 'function') {
      const val = await AsyncStorage.getItem(key);
      if (val !== null) {
        memoryStore[key] = val;
        return val;
      }
    }
  } catch {
    // Native module not linked in current APK build, gracefully fall back to memory
  }
  return memoryStore[key] ?? null;
}

async function safeSetItem(key: string, value: string): Promise<void> {
  memoryStore[key] = value;
  try {
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    if (AsyncStorage && typeof AsyncStorage.setItem === 'function') {
      await AsyncStorage.setItem(key, value);
    }
  } catch {
    // Native module not linked in current APK build, gracefully fall back to memory
  }
}

export const SettingsStorage = {
  // Theme Persistence
  async getThemeMode(): Promise<ThemeMode> {
    const saved = await safeGetItem(KEY_THEME_MODE);
    if (saved === 'dark' || saved === 'light' || saved === 'system') {
      return saved;
    }
    return 'dark';
  },

  async saveThemeMode(mode: ThemeMode): Promise<void> {
    await safeSetItem(KEY_THEME_MODE, mode);
  },

  // Monitored SIM Persistence
  async getMonitoredSim(): Promise<MonitoredSimSetting> {
    const saved = await safeGetItem(KEY_MONITORED_SIM);
    if (saved === 'ALL' || saved === 'SIM_1' || saved === 'SIM_2') {
      return saved;
    }
    return 'ALL';
  },

  async saveMonitoredSim(setting: MonitoredSimSetting): Promise<void> {
    await safeSetItem(KEY_MONITORED_SIM, setting);
  },

  // Legal Consent
  async hasAcceptedLegalConsent(): Promise<boolean> {
    const saved = await safeGetItem(KEY_LEGAL_CONSENT);
    return saved === 'true';
  },

  async saveAcceptedLegalConsent(accepted: boolean): Promise<void> {
    await safeSetItem(KEY_LEGAL_CONSENT, accepted ? 'true' : 'false');
  },
};
