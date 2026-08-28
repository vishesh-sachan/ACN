import { Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';

export default function AppTabs() {
  const { theme } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarActiveTintColor: theme.textPrimary,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.2,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Monitor',
          tabBarIcon: ({ color, focused }) => (
            <Feather
              name="activity"
              size={19}
              color={color}
              style={{ transform: [{ scale: focused ? 1.08 : 1 }] }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Settings & Health',
          tabBarIcon: ({ color, focused }) => (
            <Feather
              name="sliders"
              size={19}
              color={color}
              style={{ transform: [{ scale: focused ? 1.08 : 1 }] }}
            />
          ),
        }}
      />
    </Tabs>
  );
}
