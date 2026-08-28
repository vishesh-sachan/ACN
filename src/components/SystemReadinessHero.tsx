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
          {/* Status Ring Capsule (Subtle, calm design) */}
          <View
            style={[
              styles.statusRing,
              {
                backgroundColor: theme.surfaceSubdued,
                borderColor: theme.borderSubtle,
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
                { color: theme.textSecondary },
              ]}>
              {isAllOptimal ? 'System Ready' : `${passedCount}/3 Configured`}
            </Text>
          </View>

          <Text style={[styles.mainHeadline, { color: theme.textPrimary }]}>
            {isActive
              ? 'Live Call Telemetry'
              : isEnabled
              ? 'Setup Incomplete'
              : 'Monitoring Paused'}
          </Text>
          <Text style={[styles.subHeadline, { color: theme.textMuted }]}>
            {isActive
              ? 'Streaming cellular events to webhook'
              : isEnabled
              ? 'Complete configuration to begin'
              : 'Turn on switch to resume telemetry'}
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

      {/* 3 Balanced Subsystem Pills (Calm, neutral titanium styling) */}
      <View style={styles.capsulesRow}>
        {/* 1. Call Detection */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(1)}
          style={[
            styles.healthCapsule,
            {
              backgroundColor: theme.surfaceSubdued,
              borderColor: hasPerms ? theme.borderSubtle : theme.status.warningBorder,
            },
          ]}>
          <Feather
            name={hasPerms ? 'check' : 'alert-circle'}
            size={12}
            color={hasPerms ? theme.textSecondary : theme.status.warning}
          />
          <Text
            style={[
              styles.healthCapsuleText,
              { color: hasPerms ? theme.textSecondary : theme.status.warning },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit>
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
              backgroundColor: theme.surfaceSubdued,
              borderColor: hasWebhook ? theme.borderSubtle : theme.status.warningBorder,
            },
          ]}>
          <Feather
            name={hasWebhook ? 'check' : 'alert-circle'}
            size={11}
            color={hasWebhook ? theme.textSecondary : theme.status.warning}
          />
          <Text
            style={[
              styles.healthCapsuleText,
              { color: hasWebhook ? theme.textSecondary : theme.status.warning },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit>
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
              backgroundColor: theme.surfaceSubdued,
              borderColor: isBatteryOptimized ? theme.borderSubtle : theme.status.warningBorder,
            },
          ]}>
          <Feather
            name={isBatteryOptimized ? 'check' : 'alert-triangle'}
            size={11}
            color={isBatteryOptimized ? theme.textSecondary : theme.status.warning}
          />
          <Text
            style={[
              styles.healthCapsuleText,
              { color: isBatteryOptimized ? theme.textSecondary : theme.status.warning },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit>
            Background
          </Text>
        </TouchableOpacity>
      </View>

      {!isAllOptimal && (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(getFirstIncompleteStep())}
          style={[styles.wizardCapsuleBtn, { backgroundColor: theme.surfaceSubdued }]}>
          <Text style={[styles.wizardCapsuleText, { color: theme.textPrimary }]}>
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
    width: 6,
    height: 6,
    borderRadius: BrandTheme.radius.full,
  },
  statusRingText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.1,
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
