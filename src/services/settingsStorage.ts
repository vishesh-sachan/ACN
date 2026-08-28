import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemeMode } from '@/context/ThemeContext';

export type MonitoredSimSetting = 'ALL' | 'SIM_1' | 'SIM_2';

const KEY_THEME_MODE = '@acn_theme_mode';
const KEY_MONITORED_SIM = '@acn_monitored_sim';

export const SettingsStorage = {
  // Theme Persistence
  async getThemeMode(): Promise<ThemeMode> {
    try {
      const saved = await AsyncStorage.getItem(KEY_THEME_MODE);
      if (saved === 'dark' || saved === 'light' || saved === 'system') {
        return saved;
      }
    } catch (e) {
      console.warn('Failed to load theme mode:', e);
    }
    return 'dark';
  },

  async saveThemeMode(mode: ThemeMode): Promise<void> {
    try {
      await AsyncStorage.setItem(KEY_THEME_MODE, mode);
    } catch (e) {
      console.warn('Failed to save theme mode:', e);
    }
  },

  // Monitored SIM Persistence
  async getMonitoredSim(): Promise<MonitoredSimSetting> {
    try {
      const saved = await AsyncStorage.getItem(KEY_MONITORED_SIM);
      if (saved === 'ALL' || saved === 'SIM_1' || saved === 'SIM_2') {
        return saved;
      }
    } catch (e) {
      console.warn('Failed to load monitored SIM setting:', e);
    }
    return 'ALL';
  },

  async saveMonitoredSim(setting: MonitoredSimSetting): Promise<void> {
    try {
      await AsyncStorage.setItem(KEY_MONITORED_SIM, setting);
    } catch (e) {
      console.warn('Failed to save monitored SIM setting:', e);
    }
  },
};
