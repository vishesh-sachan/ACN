import React from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import type { PermissionsStatus } from 'acn-call-monitor';

interface SystemReadinessHeroProps {
  isEnabled: boolean;
  isActive: boolean;
  permissions: PermissionsStatus;
  isBatteryOptimized: boolean;
  hasWebhook: boolean;
  onToggleMonitoring: (enabled: boolean) => void;
  onOpenSetupWizard: (step?: number) => void;
}

export const SystemReadinessHero: React.FC<SystemReadinessHeroProps> = ({
  isEnabled,
  isActive,
  permissions,
  isBatteryOptimized,
  hasWebhook,
  onToggleMonitoring,
  onOpenSetupWizard,
}) => {
  const { theme } = useAppTheme();

  const hasPerms =
    permissions.readPhoneState && permissions.readCallLog && permissions.readPhoneNumbers;

  const readyChecks = [hasPerms, hasWebhook, isBatteryOptimized];
  const passedCount = readyChecks.filter(Boolean).length;
  const isAllOptimal = passedCount === 3 && isActive;

  const getFirstIncompleteStep = () => {
    if (!hasPerms) return 1;
    if (!hasWebhook) return 2;
    if (!isBatteryOptimized) return 3;
    return 4;
  };

  return (
    <View
      style={[
        styles.heroCard,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}>
      {/* Top Header Row with Switch */}
      <View style={styles.topRow}>
        <View style={styles.titleColumn}>
          <View style={styles.statusBadgeRow}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isActive
                    ? theme.mint
                    : isEnabled
                    ? theme.status.warning
                    : theme.textMuted,
                },
              ]}
            />
            <Text style={[styles.statusText, { color: theme.textMuted }]}>
              {isActive
                ? 'SYSTEM ACTIVE'
                : isEnabled
                ? 'ACTION REQUIRED'
                : 'MONITORING PAUSED'}
            </Text>
          </View>
          <Text style={[styles.headline, { color: theme.textPrimary }]}>
            {isActive
              ? '24/7 Call Telemetry'
              : isEnabled
              ? 'Setup Incomplete'
              : 'Monitoring Paused'}
          </Text>
        </View>

        <Switch
          value={isEnabled}
          onValueChange={onToggleMonitoring}
          trackColor={{
            false: theme.surfaceActive,
            true: theme.mint,
          }}
          thumbColor="#FFFFFF"
        />
      </View>

      {/* 3 Low-Profile Health Check Pills */}
      <View style={styles.pillsRow}>
        {/* 1. Call Detection */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(1)}
          style={[
            styles.healthPill,
            {
              backgroundColor: hasPerms ? theme.mintBg : theme.surfaceSubdued,
              borderColor: hasPerms ? theme.mintBorder : theme.borderSubtle,
            },
          ]}>
          <Feather
            name={hasPerms ? 'check' : 'alert-circle'}
            size={11}
            color={hasPerms ? theme.mint : theme.status.warning}
          />
          <Text
            style={[
              styles.healthPillText,
              { color: hasPerms ? theme.mint : theme.textMuted },
            ]}>
            Call Sensors
          </Text>
        </TouchableOpacity>

        {/* 2. Webhook Linked */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(2)}
          style={[
            styles.healthPill,
            {
              backgroundColor: hasWebhook ? theme.mintBg : theme.surfaceSubdued,
              borderColor: hasWebhook ? theme.mintBorder : theme.borderSubtle,
            },
          ]}>
          <Feather
            name={hasWebhook ? 'check' : 'alert-circle'}
            size={11}
            color={hasWebhook ? theme.mint : theme.status.warning}
          />
          <Text
            style={[
              styles.healthPillText,
              { color: hasWebhook ? theme.mint : theme.textMuted },
            ]}>
            Webhook Link
          </Text>
        </TouchableOpacity>

        {/* 3. Background Shield */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(3)}
          style={[
            styles.healthPill,
            {
              backgroundColor: isBatteryOptimized ? theme.mintBg : theme.surfaceSubdued,
              borderColor: isBatteryOptimized ? theme.mintBorder : theme.borderSubtle,
            },
          ]}>
          <Feather
            name={isBatteryOptimized ? 'shield' : 'alert-triangle'}
            size={11}
            color={isBatteryOptimized ? theme.mint : theme.status.warning}
          />
          <Text
            style={[
              styles.healthPillText,
              { color: isBatteryOptimized ? theme.mint : theme.textMuted },
            ]}>
            BG Shield
          </Text>
        </TouchableOpacity>
      </View>

      {!isAllOptimal && (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(getFirstIncompleteStep())}
          style={[styles.resolveBanner, { backgroundColor: theme.surfaceSubdued }]}>
          <Text style={[styles.resolveBannerText, { color: theme.mint }]}>
            Complete Setup ({passedCount}/3 Ready) →
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  heroCard: {
    borderRadius: BrandTheme.radius.lg,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleColumn: {
    flex: 1,
  },
  statusBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: BrandTheme.radius.full,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  headline: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  healthPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4.5,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: BrandTheme.radius.sm,
    borderWidth: 1,
  },
  healthPillText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  resolveBanner: {
    marginTop: 10,
    paddingVertical: 7,
    borderRadius: BrandTheme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resolveBannerText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
