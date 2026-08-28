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
        styles.capsuleCard,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}>
      {/* Top Live Activity Header */}
      <View style={styles.topRow}>
        <View style={styles.activityInfo}>
          {/* Status Ring Capsule */}
          <View
            style={[
              styles.statusRing,
              {
                backgroundColor: isAllOptimal ? theme.mintBg : theme.status.warningBg,
                borderColor: isAllOptimal ? theme.mintBorder : theme.status.warningBorder,
              },
            ]}>
            <View
              style={[
                styles.glowingDot,
                { backgroundColor: isAllOptimal ? theme.mint : theme.status.warning },
              ]}
            />
            <Text
              style={[
                styles.statusRingText,
                { color: isAllOptimal ? theme.mint : theme.status.warning },
              ]}>
              {isAllOptimal ? 'Ready: 100%' : `${passedCount}/3 Subsystems`}
            </Text>
          </View>

          <Text style={[styles.mainHeadline, { color: theme.textPrimary }]}>
            {isActive
              ? 'Live Call Telemetry'
              : isEnabled
              ? 'Action Needed'
              : 'Monitoring Paused'}
          </Text>
          <Text style={[styles.subHeadline, { color: theme.textMuted }]}>
            {isActive
              ? 'Streaming cellular events to webhook'
              : isEnabled
              ? 'Complete system setup to begin'
              : 'Turn on switch to start monitoring'}
          </Text>
        </View>

        {/* Apple Switch */}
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

      {/* 3 Rounded Capsule Health Pills */}
      <View style={styles.capsulesRow}>
        {/* 1. Call Detection */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(1)}
          style={[
            styles.healthCapsule,
            {
              backgroundColor: hasPerms ? theme.mintBg : theme.surfaceSubdued,
              borderColor: hasPerms ? theme.mintBorder : theme.borderSubtle,
            },
          ]}>
          <Feather
            name={hasPerms ? 'check-circle' : 'alert-circle'}
            size={12}
            color={hasPerms ? theme.mint : theme.status.warning}
          />
          <Text
            style={[
              styles.healthCapsuleText,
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
            styles.healthCapsule,
            {
              backgroundColor: hasWebhook ? theme.mintBg : theme.surfaceSubdued,
              borderColor: hasWebhook ? theme.mintBorder : theme.borderSubtle,
            },
          ]}>
          <Feather
            name={hasWebhook ? 'check-circle' : 'alert-circle'}
            size={12}
            color={hasWebhook ? theme.mint : theme.status.warning}
          />
          <Text
            style={[
              styles.healthCapsuleText,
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
            styles.healthCapsule,
            {
              backgroundColor: isBatteryOptimized ? theme.mintBg : theme.surfaceSubdued,
              borderColor: isBatteryOptimized ? theme.mintBorder : theme.borderSubtle,
            },
          ]}>
          <Feather
            name={isBatteryOptimized ? 'shield' : 'alert-triangle'}
            size={12}
            color={isBatteryOptimized ? theme.mint : theme.status.warning}
          />
          <Text
            style={[
              styles.healthCapsuleText,
              { color: isBatteryOptimized ? theme.mint : theme.textMuted },
            ]}>
            Shield
          </Text>
        </TouchableOpacity>
      </View>

      {!isAllOptimal && (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(getFirstIncompleteStep())}
          style={[styles.wizardCapsuleBtn, { backgroundColor: theme.surfaceSubdued }]}>
          <Text style={[styles.wizardCapsuleText, { color: theme.mint }]}>
            Complete Setup ({passedCount}/3 Ready) →
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  capsuleCard: {
    borderRadius: BrandTheme.radius.xl,
    padding: 18,
    borderWidth: 1,
    marginBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  activityInfo: {
    flex: 1,
    marginRight: 12,
  },
  statusRing: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
    marginBottom: 8,
  },
  glowingDot: {
    width: 6.5,
    height: 6.5,
    borderRadius: BrandTheme.radius.full,
  },
  statusRingText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  mainHeadline: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 2,
  },
  subHeadline: {
    fontSize: 12,
    lineHeight: 16,
  },
  capsulesRow: {
    flexDirection: 'row',
    gap: 7,
  },
  healthCapsule: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
  },
  healthCapsuleText: {
    fontSize: 11,
    fontWeight: '600',
  },
  wizardCapsuleBtn: {
    marginTop: 12,
    paddingVertical: 9,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wizardCapsuleText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
