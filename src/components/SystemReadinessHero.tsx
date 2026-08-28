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

  // Readiness score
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
        styles.unitBay,
        {
          backgroundColor: theme.surface,
          borderColor: theme.borderStrong,
        },
      ]}>
      {/* Unit Header Stencil */}
      <View style={[styles.stencilHeader, { borderBottomColor: theme.borderSubtle }]}>
        <View style={styles.stencilLeft}>
          <Text style={[styles.stencilCode, { color: theme.textMuted }]}>
            SYS.01 // TRANSMITTER
          </Text>
          <View
            style={[
              styles.ledDot,
              {
                backgroundColor: isActive
                  ? theme.accentOrange
                  : isEnabled
                  ? theme.status.warning
                  : theme.textDisabled,
              },
            ]}
          />
        </View>

        <Text style={[styles.clockFreq, { color: theme.textMuted }]}>
          {isActive ? 'ARMED // 24.7' : 'STANDBY'}
        </Text>
      </View>

      {/* Main Console Section */}
      <View style={styles.consoleBody}>
        <View style={styles.statusDisplay}>
          <Text style={[styles.unitHeadline, { color: theme.textPrimary }]}>
            {isActive
              ? 'DISPATCHER ARMED'
              : isEnabled
              ? 'CALIBRATION REQUIRED'
              : 'TRANSMITTER OFF'}
          </Text>
          <Text style={[styles.subStatus, { color: theme.textSecondary }]}>
            {isActive
              ? 'Listening on SIM channels & streaming to webhook'
              : isEnabled
              ? 'Grant required hardware sensor permissions'
              : 'Monitoring is paused. No events recorded'}
          </Text>
        </View>

        {/* Mechanical Switch */}
        <Switch
          value={isEnabled}
          onValueChange={onToggleMonitoring}
          trackColor={{
            false: theme.surfaceActive,
            true: theme.accentOrange,
          }}
          thumbColor="#FFFFFF"
        />
      </View>

      {/* Telemetry LED Indicators Row */}
      <View style={[styles.ledMatrixRow, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}>
        {/* 1. Call Detection Sensor */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(1)}
          style={[
            styles.telemetryPill,
            {
              backgroundColor: hasPerms ? theme.accentCyanBg : theme.accentOrangeBg,
              borderColor: hasPerms ? theme.accentCyanBorder : theme.accentOrangeBorder,
            },
          ]}>
          <View
            style={[
              styles.microLed,
              { backgroundColor: hasPerms ? theme.accentCyan : theme.accentOrange },
            ]}
          />
          <Text
            style={[
              styles.telemetryPillText,
              { color: hasPerms ? theme.accentCyan : theme.accentOrange },
            ]}>
            RX/TX SENSOR
          </Text>
        </TouchableOpacity>

        {/* 2. Webhook Gateway */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(2)}
          style={[
            styles.telemetryPill,
            {
              backgroundColor: hasWebhook ? theme.accentCyanBg : theme.accentOrangeBg,
              borderColor: hasWebhook ? theme.accentCyanBorder : theme.accentOrangeBorder,
            },
          ]}>
          <View
            style={[
              styles.microLed,
              { backgroundColor: hasWebhook ? theme.accentCyan : theme.accentOrange },
            ]}
          />
          <Text
            style={[
              styles.telemetryPillText,
              { color: hasWebhook ? theme.accentCyan : theme.accentOrange },
            ]}>
            HTTPS GATEWAY
          </Text>
        </TouchableOpacity>

        {/* 3. Background Shield */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(3)}
          style={[
            styles.telemetryPill,
            {
              backgroundColor: isBatteryOptimized ? theme.accentCyanBg : theme.accentOrangeBg,
              borderColor: isBatteryOptimized ? theme.accentCyanBorder : theme.accentOrangeBorder,
            },
          ]}>
          <View
            style={[
              styles.microLed,
              { backgroundColor: isBatteryOptimized ? theme.accentCyan : theme.accentOrange },
            ]}
          />
          <Text
            style={[
              styles.telemetryPillText,
              { color: isBatteryOptimized ? theme.accentCyan : theme.accentOrange },
            ]}>
            BG SHIELD
          </Text>
        </TouchableOpacity>
      </View>

      {!isAllOptimal && (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => onOpenSetupWizard(getFirstIncompleteStep())}
          style={[styles.resolveBanner, { borderTopColor: theme.borderSubtle }]}>
          <Text style={[styles.resolveBannerText, { color: theme.accentOrange }]}>
            CALIBRATE SYSTEM [{passedCount}/3 READY] →
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  unitBay: {
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    marginBottom: 12,
    overflow: 'hidden',
  },
  stencilHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  stencilLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stencilCode: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  ledDot: {
    width: 6,
    height: 6,
    borderRadius: BrandTheme.radius.full,
  },
  clockFreq: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  consoleBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  statusDisplay: {
    flex: 1,
    marginRight: 10,
  },
  unitHeadline: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  subStatus: {
    fontSize: 11,
    lineHeight: 15,
  },
  ledMatrixRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  telemetryPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 5,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  microLed: {
    width: 4.5,
    height: 4.5,
    borderRadius: BrandTheme.radius.full,
  },
  telemetryPillText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  resolveBanner: {
    paddingVertical: 8,
    alignItems: 'center',
    borderTopWidth: 1,
  },
  resolveBannerText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
});
