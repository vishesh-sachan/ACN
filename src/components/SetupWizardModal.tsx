import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import type { PermissionsStatus, WebhookTestResult } from 'acn-call-monitor';

interface SetupWizardModalProps {
  visible: boolean;
  initialStep?: number;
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
  initialStep = 1,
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
  const { theme } = useAppTheme();
  const [currentStep, setCurrentStep] = useState(initialStep);
  const [webhookUrl, setWebhookUrl] = useState(initialWebhookUrl || '');
  const [authToken, setAuthToken] = useState(initialAuthToken || '');
  const [isRequestingPerms, setIsRequestingPerms] = useState(false);
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const [testResult, setTestResult] = useState<WebhookTestResult | null>(null);

  useEffect(() => {
    if (visible) {
      setCurrentStep(initialStep);
      setWebhookUrl(initialWebhookUrl || '');
      setAuthToken(initialAuthToken || '');
      setTestResult(null);
    }
  }, [visible, initialStep, initialWebhookUrl, initialAuthToken]);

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
    { num: 1, title: 'SENSORS' },
    { num: 2, title: 'GATEWAY' },
    { num: 3, title: 'SHIELD' },
    { num: 4, title: 'ARM' },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDismiss}>
      <Pressable style={styles.overlay} onPress={onDismiss}>
        <Pressable
          style={[
            styles.sheetContainer,
            { backgroundColor: theme.backgroundSubtle, borderColor: theme.borderStrong },
          ]}
          onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border, backgroundColor: theme.surfaceSubdued }]}>
            <View>
              <Text style={[styles.wizardTitle, { color: theme.textPrimary }]}>
                ACN // SYSTEM CALIBRATION WIZARD
              </Text>
              <Text style={[styles.wizardSubtitle, { color: theme.accentCyan }]}>
                PHASE 0{currentStep}/04: {steps[currentStep - 1].title}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={onDismiss}>
              <Feather name="x" size={14} color={theme.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Stepper Progress Bar */}
          <View style={[styles.stepperContainer, { backgroundColor: theme.surface, borderBottomColor: theme.borderSubtle }]}>
            {steps.map((s) => {
              const isCurrent = s.num === currentStep;
              const isPast = s.num < currentStep;
              return (
                <TouchableOpacity
                  key={s.num}
                  style={styles.stepItem}
                  onPress={() => setCurrentStep(s.num)}>
                  <View
                    style={[
                      styles.stepBox,
                      { backgroundColor: theme.surfaceSubdued, borderColor: theme.border },
                      isCurrent && { backgroundColor: theme.accentOrange, borderColor: theme.accentOrange },
                      isPast && { backgroundColor: theme.accentCyanBg, borderColor: theme.accentCyanBorder },
                    ]}>
                    <Text
                      style={[
                        styles.stepNum,
                        { color: theme.textMuted },
                        isCurrent && { color: '#FFFFFF' },
                        isPast && { color: theme.accentCyan },
                      ]}>
                      0{s.num}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      { color: isCurrent ? theme.textPrimary : theme.textMuted },
                    ]}>
                    {s.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollInner}>
            {/* STEP 1: SENSORS */}
            {currentStep === 1 && (
              <View style={[styles.stepCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.stepHeading, { color: theme.textPrimary }]}>
                  TELEMETRY SENSOR PERMISSIONS
                </Text>
                <Text style={[styles.stepBody, { color: theme.textSecondary }]}>
                  Authorize Android call state & duration sensors. Zero microphone audio recorded.
                </Text>

                <View style={styles.permsChecklist}>
                  <View style={styles.checkRow}>
                    <Text style={[styles.checkLed, { color: permissions.readPhoneState ? theme.accentCyan : theme.accentOrange }]}>●</Text>
                    <View style={styles.checkInfo}>
                      <Text style={[styles.checkTitle, { color: theme.textPrimary }]}>RX/TX Call Detection</Text>
                      <Text style={[styles.checkSub, { color: theme.textMuted }]}>
                        Detects ring, answer, and termination states in real time.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.checkRow}>
                    <Text style={[styles.checkLed, { color: permissions.readCallLog ? theme.accentCyan : theme.accentOrange }]}>●</Text>
                    <View style={styles.checkInfo}>
                      <Text style={[styles.checkTitle, { color: theme.textPrimary }]}>Stopwatch & Outcome Reconciliation</Text>
                      <Text style={[styles.checkSub, { color: theme.textMuted }]}>
                        Measures call duration and classifies answered vs missed.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.checkRow}>
                    <Text style={[styles.checkLed, { color: permissions.readPhoneNumbers ? theme.accentCyan : theme.accentOrange }]}>●</Text>
                    <View style={styles.checkInfo}>
                      <Text style={[styles.checkTitle, { color: theme.textPrimary }]}>Caller Identification</Text>
                      <Text style={[styles.checkSub, { color: theme.textMuted }]}>
                        Resolves caller phone numbers across dual SIM slots.
                      </Text>
                    </View>
                  </View>
                </View>

                {!allPermsGranted ? (
                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
                    onPress={handleRequestPermissions}
                    disabled={isRequestingPerms}>
                    {isRequestingPerms ? (
                      <ActivityIndicator size="small" color={theme.primaryForeground} />
                    ) : (
                      <Text style={[styles.primaryBtnText, { color: theme.primaryForeground }]}>
                        GRANT HARDWARE SENSORS
                      </Text>
                    )}
                  </TouchableOpacity>
                ) : (
                  <View style={[styles.successBanner, { backgroundColor: theme.accentCyanBg, borderColor: theme.accentCyanBorder }]}>
                    <Text style={[styles.successBannerText, { color: theme.accentCyan }]}>
                      ✓ ALL SENSORS ARMED AND READY
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* STEP 2: GATEWAY CONFIG */}
            {currentStep === 2 && (
              <View style={[styles.stepCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.stepHeading, { color: theme.textPrimary }]}>
                  HTTPS GATEWAY DESTINATION
                </Text>
                <Text style={[styles.stepBody, { color: theme.textSecondary }]}>
                  Enter the secure HTTP webhook URL where telemetry frames are dispatched.
                </Text>

                <Text style={[styles.inputLabel, { color: theme.textMuted }]}>ENDPOINT URL</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border, color: theme.textPrimary }]}
                  placeholder="https://api.domain.com/events/calls"
                  placeholderTextColor={theme.textMuted}
                  value={webhookUrl}
                  onChangeText={setWebhookUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />

                <Text style={[styles.inputLabel, { color: theme.textMuted }]}>BEARER AUTH TOKEN (OPTIONAL)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border, color: theme.textPrimary }]}
                  placeholder="Secret bearer key"
                  placeholderTextColor={theme.textMuted}
                  value={authToken}
                  onChangeText={setAuthToken}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: theme.primary }, !isValidUrl && styles.btnDisabled]}
                  onPress={handleTestAndSaveWebhook}
                  disabled={!isValidUrl || isTestingWebhook}>
                  {isTestingWebhook ? (
                    <ActivityIndicator size="small" color={theme.primaryForeground} />
                  ) : (
                    <Text style={[styles.primaryBtnText, { color: theme.primaryForeground }]}>
                      TEST & SAVE GATEWAY
                    </Text>
                  )}
                </TouchableOpacity>

                {testResult && (
                  <View
                    style={[
                      styles.testResultBox,
                      {
                        backgroundColor: testResult.success
                          ? theme.accentCyanBg
                          : theme.status.dangerBg,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.testResultTitle,
                        {
                          color: testResult.success
                            ? theme.accentCyan
                            : theme.status.danger,
                        },
                      ]}>
                      {testResult.success ? '✓ GATEWAY LINK VERIFIED (HTTP 200)' : '✗ GATEWAY PING FAILED'}
                    </Text>
                    <Text style={[styles.testResultMsg, { color: theme.textSecondary }]}>
                      {testResult.message}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* STEP 3: BATTERY SHIELD */}
            {currentStep === 3 && (
              <View style={[styles.stepCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.stepHeading, { color: theme.textPrimary }]}>
                  BACKGROUND DAEMON SHIELD
                </Text>
                <Text style={[styles.stepBody, { color: theme.textSecondary }]}>
                  Exempt ACN from Android battery throttling to maintain 24/7 background telemetry.
                </Text>

                <View
                  style={[
                    styles.batteryStatusBox,
                    {
                      backgroundColor: isBatteryOptimized
                        ? theme.accentCyanBg
                        : theme.accentOrangeBg,
                    },
                  ]}>
                  <Text style={[styles.batteryLed, { color: isBatteryOptimized ? theme.accentCyan : theme.accentOrange }]}>
                    ●
                  </Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.batteryStatusTitle,
                        {
                          color: isBatteryOptimized
                            ? theme.accentCyan
                            : theme.accentOrange,
                        },
                      ]}>
                      {isBatteryOptimized ? 'DAEMON SHIELD ARMED' : 'BATTERY RESTRICTION ACTIVE'}
                    </Text>
                    <Text style={[styles.batteryStatusSub, { color: theme.textSecondary }]}>
                      {isBatteryOptimized
                        ? 'ACN is exempt from Android process killing.'
                        : 'Tap below to exempt ACN from background sleep.'}
                    </Text>
                  </View>
                </View>

                {!isBatteryOptimized && (
                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
                    onPress={onOpenBatterySettings}>
                    <Text style={[styles.primaryBtnText, { color: theme.primaryForeground }]}>
                      OPEN BATTERY OPTIMIZATION SETTINGS
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* STEP 4: ARM */}
            {currentStep === 4 && (
              <View style={[styles.stepCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.stepHeading, { color: theme.textPrimary }]}>
                  READY TO ARM DISPATCHER
                </Text>
                <Text style={[styles.stepBody, { color: theme.textSecondary }]}>
                  Calibration complete. The telemetry daemon operates independently 24/7.
                </Text>

                <View style={[styles.readySummary, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>CALL SENSORS</Text>
                    <Text style={[styles.summaryVal, { color: theme.accentCyan }]}>ARMED</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>OFFLINE BUFFER</Text>
                    <Text style={[styles.summaryVal, { color: theme.accentCyan }]}>ACTIVE</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>BOOT AUTO-RESTART</Text>
                    <Text style={[styles.summaryVal, { color: theme.accentCyan }]}>CONFIGURED</Text>
                  </View>
                </View>

                <TouchableOpacity style={[styles.activateBtn, { backgroundColor: theme.accentOrange }]} onPress={onFinishSetup}>
                  <Text style={styles.activateBtnText}>ARM TELEMETRY TRANSMITTER</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Navigation */}
            <View style={styles.navRow}>
              {currentStep > 1 && (
                <TouchableOpacity
                  style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  onPress={() => setCurrentStep((prev) => prev - 1)}>
                  <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>&lt; PREV</Text>
                </TouchableOpacity>
              )}

              {currentStep < 4 && (
                <TouchableOpacity
                  style={[styles.nextBtn, { backgroundColor: theme.primary }, currentStep === 1 && { marginLeft: 'auto' }]}
                  onPress={() => setCurrentStep((prev) => prev + 1)}>
                  <Text style={[styles.nextBtnText, { color: theme.primaryForeground }]}>NEXT &gt;</Text>
                </TouchableOpacity>
              )}
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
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
    borderTopLeftRadius: BrandTheme.radius.xs,
    borderTopRightRadius: BrandTheme.radius.xs,
    borderWidth: 1,
    maxHeight: '90%',
    paddingBottom: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  wizardTitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  wizardSubtitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '800',
    marginTop: 2,
  },
  closeBtn: {
    width: 26,
    height: 26,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  stepItem: {
    alignItems: 'center',
    gap: 3,
  },
  stepBox: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '900',
  },
  stepLabel: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  scrollContent: {
    flexGrow: 0,
  },
  scrollInner: {
    padding: 12,
    gap: 10,
  },
  stepCard: {
    borderRadius: BrandTheme.radius.xs,
    padding: 12,
    borderWidth: 1,
  },
  stepHeading: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  stepBody: {
    fontSize: 11.5,
    lineHeight: 16,
    marginBottom: 10,
  },
  permsChecklist: {
    gap: 8,
    marginBottom: 12,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  checkLed: {
    fontSize: 10,
    marginTop: 1,
  },
  checkInfo: {
    flex: 1,
  },
  checkTitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 1,
  },
  checkSub: {
    fontSize: 10.5,
    lineHeight: 14,
  },
  primaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: BrandTheme.radius.xs,
    marginTop: 4,
  },
  primaryBtnText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.8,
  },
  btnDisabled: {
    opacity: 0.45,
  },
  successBanner: {
    padding: 8,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
    alignItems: 'center',
  },
  successBannerText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '900',
  },
  inputLabel: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 3,
    marginTop: 4,
  },
  input: {
    fontFamily: BrandTheme.typography.monoFont,
    borderRadius: BrandTheme.radius.xs,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 11.5,
    borderWidth: 1,
    marginBottom: 7,
  },
  testResultBox: {
    marginTop: 8,
    padding: 8,
    borderRadius: BrandTheme.radius.xs,
  },
  testResultTitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 2,
  },
  testResultMsg: {
    fontSize: 10.5,
  },
  batteryStatusBox: {
    flexDirection: 'row',
    gap: 8,
    padding: 9,
    borderRadius: BrandTheme.radius.xs,
    marginBottom: 10,
  },
  batteryLed: {
    fontSize: 12,
  },
  batteryStatusTitle: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10.5,
    fontWeight: '800',
    marginBottom: 2,
  },
  batteryStatusSub: {
    fontSize: 10.5,
    lineHeight: 14,
  },
  readySummary: {
    borderRadius: BrandTheme.radius.xs,
    padding: 10,
    gap: 5,
    marginBottom: 10,
    borderWidth: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '700',
  },
  summaryVal: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 9.5,
    fontWeight: '900',
  },
  activateBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: BrandTheme.radius.xs,
  },
  activateBtnText: {
    color: '#FFFFFF',
    fontFamily: BrandTheme.typography.monoFont,
    fontWeight: '900',
    fontSize: 11.5,
    letterSpacing: 0.8,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  backBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: BrandTheme.radius.xs,
    borderWidth: 1,
  },
  backBtnText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '800',
  },
  nextBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: BrandTheme.radius.xs,
    marginLeft: 'auto',
  },
  nextBtnText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 10,
    fontWeight: '900',
  },
});
