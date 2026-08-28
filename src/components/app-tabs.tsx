import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';

export default function AppTabs() {
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          height: 54 + Math.max(insets.bottom, 8),
          paddingBottom: Math.max(insets.bottom, 6),
          paddingTop: 6,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarActiveTintColor: theme.mint,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarButton: (props: any) => (
          <TouchableOpacity
            activeOpacity={0.65}
            onPress={props.onPress}
            onLongPress={props.onLongPress}
            accessibilityState={props.accessibilityState}
            accessibilityLabel={props.accessibilityLabel}
            style={[props.style, styles.tabBtn]}>
            {props.children}
          </TouchableOpacity>
        ),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <View style={styles.iconWrapper}>
              <Feather
                name="home"
                size={21}
                color={focused ? theme.textPrimary : theme.textMuted}
              />
              {focused && (
                <View
                  style={[
                    styles.activePip,
                    { backgroundColor: theme.mint },
                  ]}
                />
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, focused }) => (
            <View style={styles.iconWrapper}>
              <Feather
                name="settings"
                size={21}
                color={focused ? theme.textPrimary : theme.textMuted}
              />
              {focused && (
                <View
                  style={[
                    styles.activePip,
                    { backgroundColor: theme.mint },
                  ]}
                />
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="webhook"
        options={{
          href: null,
          tabBarStyle: { display: 'none' },
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  activePip: {
    width: 4,
    height: 4,
    borderRadius: BrandTheme.radius.full,
  },
});
