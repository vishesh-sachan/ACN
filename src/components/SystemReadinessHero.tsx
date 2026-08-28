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

  // Calculate readiness score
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
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      {/* Top Header Row */}
      <View style={styles.topRow}>
        <View style={styles.statusInfo}>
          <View style={styles.titleWithDot}>
            <View
              style={[
                styles.pulseDot,
                {
                  backgroundColor: isActive
                    ? theme.status.success
                    : isEnabled
                    ? theme.status.warning
                    : theme.status.danger,
                },
              ]}
            />
            <Text style={[styles.cardTitle, { color: theme.textMuted }]}>
              SYSTEM READINESS
            </Text>
          </View>
          <Text
            style={[
              styles.statusHeadline,
              {
                color: isActive
                  ? theme.status.success
                  : isEnabled
                  ? theme.status.warning
                  : theme.textPrimary,
              },
            ]}>
            {isActive
              ? 'Monitoring Active'
              : isEnabled
              ? 'Action Required'
              : 'Monitoring Paused'}
          </Text>
        </View>

        <Switch
          value={isEnabled}
          onValueChange={onToggleMonitoring}
          trackColor={{ false: theme.surfaceActive, true: theme.status.success }}
          thumbColor="#FFFFFF"
        />
      </View>

      {/* Readiness Badge */}
      <View style={styles.readinessRow}>
        <View
          style={[
            styles.readinessPill,
            {
              backgroundColor: isAllOptimal ? theme.status.successBg : theme.status.warningBg,
              borderColor: isAllOptimal ? theme.status.successBorder : theme.status.warningBorder,
            },
          ]}>
          <Feather
            name={isAllOptimal ? 'check-circle' : 'alert-circle'}
            size={12}
            color={isAllOptimal ? theme.status.success : theme.status.warning}
          />
          <Text
            style={[
              styles.readinessText,
              { color: isAllOptimal ? theme.status.success : theme.status.warning },
            ]}>
            {isAllOptimal ? '100% Optimal' : `${passedCount}/3 Subsystems Ready`}
          </Text>
        </View>

        {!isAllOptimal && (
          <TouchableOpacity onPress={() => onOpenSetupWizard(getFirstIncompleteStep())}>
            <Text style={[styles.wizardLink, { color: theme.status.info }]}>
              Run Setup Wizard →
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* 3 Glanceable Subsystem Health Pills */}
      <View style={styles.healthPillsRow}>
        {/* 1. Call Detection */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(1)}
          style={[
            styles.healthPill,
            {
              backgroundColor: hasPerms ? theme.status.successBg : theme.status.dangerBg,
              borderColor: hasPerms ? theme.status.successBorder : theme.status.dangerBorder,
            },
          ]}>
          <Feather
            name={hasPerms ? 'check' : 'x'}
            size={11}
            color={hasPerms ? theme.status.success : theme.status.danger}
          />
          <Text
            style={[
              styles.healthPillText,
              { color: hasPerms ? theme.status.success : theme.status.danger },
            ]}>
            Call Detection
          </Text>
        </TouchableOpacity>

        {/* 2. Webhook Linked */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(2)}
          style={[
            styles.healthPill,
            {
              backgroundColor: hasWebhook ? theme.status.successBg : theme.status.warningBg,
              borderColor: hasWebhook ? theme.status.successBorder : theme.status.warningBorder,
            },
          ]}>
          <Feather
            name={hasWebhook ? 'check' : 'alert-circle'}
            size={11}
            color={hasWebhook ? theme.status.success : theme.status.warning}
          />
          <Text
            style={[
              styles.healthPillText,
              { color: hasWebhook ? theme.status.success : theme.status.warning },
            ]}>
            Webhook Linked
          </Text>
        </TouchableOpacity>

        {/* 3. Background Protected */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(3)}
          style={[
            styles.healthPill,
            {
              backgroundColor: isBatteryOptimized ? theme.status.successBg : theme.status.warningBg,
              borderColor: isBatteryOptimized ? theme.status.successBorder : theme.status.warningBorder,
            },
          ]}>
          <Feather
            name={isBatteryOptimized ? 'shield' : 'alert-triangle'}
            size={11}
            color={isBatteryOptimized ? theme.status.success : theme.status.warning}
          />
          <Text
            style={[
              styles.healthPillText,
              { color: isBatteryOptimized ? theme.status.success : theme.status.warning },
            ]}>
            Background Shield
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: BrandTheme.radius.lg,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statusInfo: {
    flex: 1,
  },
  titleWithDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  pulseDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: BrandTheme.radius.full,
  },
  cardTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  statusHeadline: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  readinessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  readinessPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
  },
  readinessText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  wizardLink: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  healthPillsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  healthPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: BrandTheme.radius.sm,
    borderWidth: 1,
  },
  healthPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
});
