import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useAppTheme } from '@/context/ThemeContext';

export default function AppTabs() {
  const { theme } = useAppTheme();

  return (
    <NativeTabs
      backgroundColor={theme.background}
      indicatorColor={theme.surfaceSubdued}
      labelStyle={{ selected: { color: theme.textPrimary } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Monitor</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/home.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="explore">
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          src={require('@/assets/images/tabIcons/explore.png')}
          renderingMode="template"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
