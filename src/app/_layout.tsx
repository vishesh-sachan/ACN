import React, { useEffect } from 'react';
import { ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppThemeProvider, useAppTheme } from '@/context/ThemeContext';
import AppTabs from '@/components/app-tabs';

SplashScreen.preventAutoHideAsync();

function RootApp() {
  const { isDark } = useAppTheme();

  useEffect(() => {
    // Hide native splash screen once the app is mounted
    SplashScreen.hideAsync().catch(() => {});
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
