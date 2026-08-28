import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BrandTheme } from '@/constants/theme';
import type { PermissionsStatus, WebhookTestResult } from 'acn-call-monitor';

interface SetupWizardModalProps {
  visible: boolean;
  permissions: PermissionsStatus;
  isBatteryOptimized: boolean;
  initialWebhookUrl?: string | null;
  initialAuthToken?: string | null;
  onRequestPermissions: () => Promise<PermissionsStatus>;
  onOpenBatterySettings: () => Promise<void>;
  onSaveWebhook: (url: string, token: string | null) => Promise<boolean>;
  onTestWebhook: (url: string, token: string | null) => Promise<WebhookTestResult>;
  onFinishSetup: () => void;
  onDismiss: () => void;
}

export const SetupWizardModal: React.FC<SetupWizardModalProps> = ({
  visible,
  permissions,
  isBatteryOptimized,
  initialWebhookUrl,
  initialAuthToken,
  onRequestPermissions,
  onOpenBatterySettings,
  onSaveWebhook,
  onTestWebhook,
  onFinishSetup,
  onDismiss,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [webhookUrl, setWebhookUrl] = useState(initialWebhookUrl || '');
  const [authToken, setAuthToken] = useState(initialAuthToken || '');
  const [isRequestingPerms, setIsRequestingPerms] = useState(false);
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const [testResult, setTestResult] = useState<WebhookTestResult | null>(null);

  const allPermsGranted =
    permissions.readPhoneState && permissions.readCallLog && permissions.readPhoneNumbers;
  const isValidUrl = webhookUrl.trim().toLowerCase().startsWith('https://');

  const handleRequestPermissions = async () => {
    setIsRequestingPerms(true);
    try {
      await onRequestPermissions();
    } finally {
      setIsRequestingPerms(false);
    }
  };

  const handleTestAndSaveWebhook = async () => {
    if (!isValidUrl) return;
    setIsTestingWebhook(true);
    setTestResult(null);
    try {
      const res = await onTestWebhook(webhookUrl.trim(), authToken.trim() || null);
      setTestResult(res);
      if (res.success) {
        await onSaveWebhook(webhookUrl.trim(), authToken.trim() || null);
      }
    } finally {
      setIsTestingWebhook(false);
    }
  };

  const steps = [
    { num: 1, title: 'Permissions' },
    { num: 2, title: 'Webhook' },
    { num: 3, title: 'Battery' },
    { num: 4, title: 'Activate' },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDismiss}>
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.wizardTitle}>ACN SETUP ONBOARDING</Text>
              <Text style={styles.wizardSubtitle}>Step {currentStep} of 4: {steps[currentStep - 1].title}</Text>
            </View>

            <TouchableOpacity style={styles.closeBtn} onPress={onDismiss}>
              <Feather name="x" size={16} color={BrandTheme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Stepper Progress Bar */}
          <View style={styles.stepperContainer}>
            {steps.map((s) => {
              const isCurrent = s.num === currentStep;
              const isPast = s.num < currentStep;
              return (
                <View key={s.num} style={styles.stepItem}>
                  <View
                    style={[
                      styles.stepCircle,
                      isCurrent && styles.stepCircleActive,
                      isPast && styles.stepCircleCompleted,
                    ]}>
                    {isPast ? (
                      <Feather name="check" size={11} color={BrandTheme.colors.status.success} />
                    ) : (
                      <Text
                        style={[
                          styles.stepNum,
                          isCurrent && styles.stepNumActive,
                        ]}>
                        {s.num}
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.stepLabel, isCurrent && styles.stepLabelActive]}>
                    {s.title}
                  </Text>
                </View>
              );
            })}
          </View>

          <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollInner}>
            {/* STEP 1: PERMISSIONS */}
            {currentStep === 1 && (
              <View style={styles.stepCard}>
                <Text style={styles.stepHeading}>Grant Android Telephony Permissions</Text>
                <Text style={styles.stepBody}>
                  ACN requires low-level telephony access to detect calls and read caller details from the SIM.
                </Text>

                <View style={styles.permsChecklist}>
                  <View style={styles.checkRow}>
                    <Feather
                      name={permissions.readPhoneState ? 'check-circle' : 'circle'}
                      size={16}
                      color={permissions.readPhoneState ? BrandTheme.colors.status.success : BrandTheme.colors.textMuted}
                    />
                    <Text style={styles.checkText}>Read Phone State (Incoming/Outgoing State)</Text>
                  </View>

                  <View style={styles.checkRow}>
                    <Feather
                      name={permissions.readCallLog ? 'check-circle' : 'circle'}
                      size={16}
                      color={permissions.readCallLog ? BrandTheme.colors.status.success : BrandTheme.colors.textMuted}
                    />
                    <Text style={styles.checkText}>Read Call Log (Accurate Duration & Outcome)</Text>
                  </View>

                  <View style={styles.checkRow}>
                    <Feather
                      name={permissions.readPhoneNumbers ? 'check-circle' : 'circle'}
                      size={16}
                      color={permissions.readPhoneNumbers ? BrandTheme.colors.status.success : BrandTheme.colors.textMuted}
                    />
                    <Text style={styles.checkText}>Read Phone Numbers (Caller ID on Android 10+)</Text>
                  </View>
                </View>

                {!allPermsGranted ? (
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={handleRequestPermissions}
                    disabled={isRequestingPerms}>
                    {isRequestingPerms ? (
                      <ActivityIndicator size="small" color={BrandTheme.colors.primaryForeground} />
                    ) : (
                      <Text style={styles.primaryBtnText}>Grant Permissions</Text>
                    )}
                  </TouchableOpacity>
                ) : (
                  <View style={styles.successBanner}>
                    <Feather name="check" size={14} color={BrandTheme.colors.status.success} />
                    <Text style={styles.successBannerText}>All telephony permissions granted!</Text>
                  </View>
                )}
              </View>
            )}

            {/* STEP 2: WEBHOOK CONFIG */}
            {currentStep === 2 && (
              <View style={styles.stepCard}>
                <Text style={styles.stepHeading}>Configure Webhook Destination</Text>
                <Text style={styles.stepBody}>
                  Enter the HTTPS endpoint URL where structured call events will be dispatched.
                </Text>

                <Text style={styles.inputLabel}>HTTPS Endpoint URL</Text>
                <TextInput
                  style={styles.input}
                  placeholder="https://api.yourdomain.com/events/calls"
                  placeholderTextColor={BrandTheme.colors.textMuted}
                  value={webhookUrl}
                  onChangeText={setWebhookUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />

                <Text style={styles.inputLabel}>Authorization Token (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Bearer token secret"
                  placeholderTextColor={BrandTheme.colors.textMuted}
                  value={authToken}
                  onChangeText={setAuthToken}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <TouchableOpacity
                  style={[styles.primaryBtn, !isValidUrl && styles.btnDisabled]}
                  onPress={handleTestAndSaveWebhook}
                  disabled={!isValidUrl || isTestingWebhook}>
                  {isTestingWebhook ? (
                    <ActivityIndicator size="small" color={BrandTheme.colors.primaryForeground} />
                  ) : (
                    <Text style={styles.primaryBtnText}>Test & Save Webhook</Text>
                  )}
                </TouchableOpacity>

                {testResult && (
                  <View
                    style={[
                      styles.testResultBox,
                      {
                        backgroundColor: testResult.success
                          ? BrandTheme.colors.status.successBg
                          : BrandTheme.colors.status.dangerBg,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.testResultTitle,
                        {
                          color: testResult.success
                            ? BrandTheme.colors.status.success
                            : BrandTheme.colors.status.danger,
                        },
                      ]}>
                      {testResult.success ? '✓ Webhook Validated' : '✗ Ping Failed'}
                    </Text>
                    <Text style={styles.testResultMsg}>{testResult.message}</Text>
                  </View>
                )}
              </View>
            )}

            {/* STEP 3: BATTERY OPTIMIZATION */}
            {currentStep === 3 && (
              <View style={styles.stepCard}>
                <Text style={styles.stepHeading}>Disable Battery Optimizations</Text>
                <Text style={styles.stepBody}>
                  Android OEM battery savers (Samsung, Xiaomi, Oppo) will terminate background services unless exempted.
                </Text>

                <View
                  style={[
                    styles.batteryStatusBox,
                    {
                      backgroundColor: isBatteryOptimized
                        ? BrandTheme.colors.status.successBg
                        : BrandTheme.colors.status.warningBg,
                    },
                  ]}>
                  <Feather
                    name={isBatteryOptimized ? 'check-circle' : 'alert-circle'}
                    size={18}
                    color={isBatteryOptimized ? BrandTheme.colors.status.success : BrandTheme.colors.status.warning}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.batteryStatusTitle,
                        {
                          color: isBatteryOptimized
                            ? BrandTheme.colors.status.success
                            : BrandTheme.colors.status.warning,
                        },
                      ]}>
                      {isBatteryOptimized ? 'Exempted from Optimization' : 'Optimization Active (Risk of Termination)'}
                    </Text>
                    <Text style={styles.batteryStatusSub}>
                      {isBatteryOptimized
                        ? 'ACN will reliably execute background broadcasts and WorkManager syncing.'
                        : 'Please tap below to exempt ACN from Android battery killing.'}
                    </Text>
                  </View>
                </View>

                {!isBatteryOptimized && (
                  <TouchableOpacity style={styles.primaryBtn} onPress={onOpenBatterySettings}>
                    <Feather name="settings" size={13} color={BrandTheme.colors.primaryForeground} />
                    <Text style={styles.primaryBtnText}>Open Android Battery Settings</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* STEP 4: ACTIVATE */}
            {currentStep === 4 && (
              <View style={styles.stepCard}>
                <Text style={styles.stepHeading}>Ready for Autonomous Execution</Text>
                <Text style={styles.stepBody}>
                  ACN is fully configured. It will run seamlessly in the background and dispatch all call events without requiring Metro or PC connection.
                </Text>

                <View style={styles.readySummary}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Telephony Interceptor</Text>
                    <Text style={[styles.summaryVal, { color: BrandTheme.colors.status.success }]}>READY</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>SQLite Durable Queue</Text>
                    <Text style={[styles.summaryVal, { color: BrandTheme.colors.status.success }]}>ACTIVE</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Boot Completion Receiver</Text>
                    <Text style={[styles.summaryVal, { color: BrandTheme.colors.status.success }]}>REGISTERED</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Audio Recording</Text>
                    <Text style={[styles.summaryVal, { color: BrandTheme.colors.textMuted }]}>DISABLED (STRICT PRIVACY)</Text>
                  </View>
                </View>

                <TouchableOpacity style={styles.activateBtn} onPress={onFinishSetup}>
                  <Feather name="play" size={14} color="#FFFFFF" />
                  <Text style={styles.activateBtnText}>Start Monitoring Now</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Step Navigation Buttons */}
            <View style={styles.navRow}>
              {currentStep > 1 && (
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => setCurrentStep((prev) => prev - 1)}>
                  <Feather name="arrow-left" size={13} color={BrandTheme.colors.textSecondary} />
                  <Text style={styles.backBtnText}>Back</Text>
                </TouchableOpacity>
              )}

              {currentStep < 4 && (
                <TouchableOpacity
                  style={[styles.nextBtn, currentStep === 1 && { marginLeft: 'auto' }]}
                  onPress={() => setCurrentStep((prev) => prev + 1)}>
                  <Text style={styles.nextBtnText}>Next</Text>
                  <Feather name="arrow-right" size={13} color={BrandTheme.colors.primaryForeground} />
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: BrandTheme.colors.backgroundSubtle,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderStrong,
    maxHeight: '90%',
    paddingBottom: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: BrandTheme.colors.border,
  },
  wizardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: BrandTheme.colors.textPrimary,
    letterSpacing: 0.8,
  },
  wizardSubtitle: {
    fontSize: 11,
    color: BrandTheme.colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: BrandTheme.radius.full,
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: BrandTheme.colors.borderSubtle,
    backgroundColor: BrandTheme.colors.surface,
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
  },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: BrandTheme.radius.full,
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: BrandTheme.colors.primary,
    borderColor: BrandTheme.colors.primary,
  },
  stepCircleCompleted: {
    backgroundColor: BrandTheme.colors.status.successBg,
    borderColor: BrandTheme.colors.status.successBorder,
  },
  stepNum: {
    fontSize: 10,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
  },
  stepNumActive: {
    color: BrandTheme.colors.primaryForeground,
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: BrandTheme.colors.textMuted,
  },
  stepLabelActive: {
    color: BrandTheme.colors.textPrimary,
  },
  scrollContent: {
    flexGrow: 0,
  },
  scrollInner: {
    padding: 20,
    gap: 16,
  },
  stepCard: {
    backgroundColor: BrandTheme.colors.surface,
    borderRadius: BrandTheme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  stepHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: BrandTheme.colors.textPrimary,
    marginBottom: 6,
  },
  stepBody: {
    fontSize: 12,
    color: BrandTheme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 14,
  },
  permsChecklist: {
    gap: 10,
    marginBottom: 16,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkText: {
    fontSize: 12,
    color: BrandTheme.colors.textPrimary,
    fontWeight: '500',
    flex: 1,
  },
  primaryBtn: {
    backgroundColor: BrandTheme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: BrandTheme.radius.md,
    marginTop: 4,
  },
  primaryBtnText: {
    color: BrandTheme.colors.primaryForeground,
    fontWeight: '700',
    fontSize: 13,
  },
  btnDisabled: {
    opacity: 0.45,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: BrandTheme.colors.status.successBg,
    padding: 10,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    borderColor: BrandTheme.colors.status.successBorder,
  },
  successBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: BrandTheme.colors.status.success,
  },
  inputLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 4,
    marginTop: 6,
  },
  input: {
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    borderRadius: BrandTheme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: BrandTheme.colors.textPrimary,
    fontSize: 13,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
    marginBottom: 8,
  },
  testResultBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: BrandTheme.radius.md,
  },
  testResultTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  testResultMsg: {
    fontSize: 11,
    color: BrandTheme.colors.textSecondary,
  },
  batteryStatusBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: BrandTheme.radius.md,
    marginBottom: 14,
  },
  batteryStatusTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  batteryStatusSub: {
    fontSize: 11,
    color: BrandTheme.colors.textSecondary,
    lineHeight: 16,
  },
  readySummary: {
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    borderRadius: BrandTheme.radius.md,
    padding: 12,
    gap: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderSubtle,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 11.5,
    color: BrandTheme.colors.textSecondary,
  },
  summaryVal: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  activateBtn: {
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: BrandTheme.radius.md,
  },
  activateBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13.5,
    letterSpacing: 0.3,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 4,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: BrandTheme.radius.md,
    backgroundColor: BrandTheme.colors.surface,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: BrandTheme.colors.textSecondary,
  },
  nextBtn: {
    backgroundColor: BrandTheme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: BrandTheme.radius.md,
    marginLeft: 'auto',
  },
  nextBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: BrandTheme.colors.primaryForeground,
  },
});
