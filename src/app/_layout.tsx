import React, { useEffect } from 'react';
import { ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppThemeProvider, useAppTheme } from '@/context/ThemeContext';
import AppTabs from '@/components/app-tabs';

import { SettingsStorage } from '@/services/settingsStorage';
import { CallMonitorService } from '@/services/callMonitorService';

SplashScreen.preventAutoHideAsync();

function RootApp() {
  const { isDark } = useAppTheme();

  useEffect(() => {
    // Hide native splash screen once the app is mounted
    SplashScreen.hideAsync().catch(() => {});

    // Synchronize saved SIM interception preference to native background service
    SettingsStorage.getMonitoredSim().then((sim) => {
      CallMonitorService.setMonitoredSim(sim).catch(() => {});
    });
  }, []);

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <AppTabs />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <RootApp />
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
