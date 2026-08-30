import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Platform,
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
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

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
    { num: 1, title: 'Permissions' },
    { num: 2, title: 'Webhook' },
    { num: 3, title: 'Shield' },
    { num: 4, title: 'Activate' },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={onDismiss}>
      <Pressable
        style={[styles.overlay, { paddingBottom: keyboardHeight }]}
        onPress={onDismiss}>
        <Pressable
          style={[
            styles.sheetContainer,
            {
              backgroundColor: theme.backgroundSubtle,
              borderColor: theme.borderStrong,
              maxHeight: keyboardHeight > 0 ? '70%' : '90%',
            },
          ]}
          onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border }]}>
            <View>
              <Text style={[styles.wizardTitle, { color: theme.textPrimary }]}>
                ACN Setup Wizard
              </Text>
              <Text style={[styles.wizardSubtitle, { color: theme.textMuted }]}>
                Step {currentStep} of 4: {steps[currentStep - 1].title}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: theme.surfaceSubdued }]}
              onPress={onDismiss}>
              <Feather name="x" size={16} color={theme.textSecondary} />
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
                      styles.stepCircle,
                      { backgroundColor: theme.surfaceSubdued, borderColor: theme.border },
                      isCurrent && { backgroundColor: theme.mint, borderColor: theme.mint },
                      isPast && { backgroundColor: theme.mintBg, borderColor: theme.mintBorder },
                    ]}>
                    {isPast ? (
                      <Feather name="check" size={11} color={theme.mint} />
                    ) : (
                      <Text
                        style={[
                          styles.stepNum,
                          { color: theme.textMuted },
                          isCurrent && { color: '#08090C' },
                        ]}>
                        {s.num}
                      </Text>
                    )}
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

          <ScrollView
            style={styles.scrollContent}
            contentContainerStyle={styles.scrollInner}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* STEP 1: PERMISSIONS */}
            {currentStep === 1 && (
              <View style={[styles.stepCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.stepHeading, { color: theme.textPrimary }]}>
                  Call Detection Permissions
                </Text>
                <Text style={[styles.stepBody, { color: theme.textSecondary }]}>
                  ACN requires telephony permissions to detect calls and measure duration. Zero audio is recorded.
                </Text>

                <View style={styles.permsChecklist}>
                  <View style={styles.checkRow}>
                    <Feather
                      name={permissions.readPhoneState ? 'check-circle' : 'circle'}
                      size={16}
                      color={permissions.readPhoneState ? theme.mint : theme.textMuted}
                    />
                    <View style={styles.checkInfo}>
                      <Text style={[styles.checkTitle, { color: theme.textPrimary }]}>Call Detection</Text>
                      <Text style={[styles.checkSub, { color: theme.textMuted }]}>
                        Detects incoming and outgoing call state in real time.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.checkRow}>
                    <Feather
                      name={permissions.readCallLog ? 'check-circle' : 'circle'}
                      size={16}
                      color={permissions.readCallLog ? theme.mint : theme.textMuted}
                    />
                    <View style={styles.checkInfo}>
                      <Text style={[styles.checkTitle, { color: theme.textPrimary }]}>Duration & Outcome</Text>
                      <Text style={[styles.checkSub, { color: theme.textMuted }]}>
                        Measures exact call seconds and answered vs missed state.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.checkRow}>
                    <Feather
                      name={permissions.readPhoneNumbers ? 'check-circle' : 'circle'}
                      size={16}
                      color={permissions.readPhoneNumbers ? theme.mint : theme.textMuted}
                    />
                    <View style={styles.checkInfo}>
                      <Text style={[styles.checkTitle, { color: theme.textPrimary }]}>Caller Identification</Text>
                      <Text style={[styles.checkSub, { color: theme.textMuted }]}>
                        Extracts phone numbers on modern Android devices.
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
                        Grant Permissions
                      </Text>
                    )}
                  </TouchableOpacity>
                ) : (
                  <View style={[styles.successBanner, { backgroundColor: theme.mintBg, borderColor: theme.mintBorder }]}>
                    <Feather name="check" size={14} color={theme.mint} />
                    <Text style={[styles.successBannerText, { color: theme.mint }]}>
                      All call permissions granted!
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* STEP 2: WEBHOOK CONFIG */}
            {currentStep === 2 && (
              <View style={[styles.stepCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.stepHeading, { color: theme.textPrimary }]}>
                  Configure Webhook Endpoint
                </Text>
                <Text style={[styles.stepBody, { color: theme.textSecondary }]}>
                  Enter the secure HTTPS URL where call events will be dispatched automatically.
                </Text>

                <Text style={[styles.inputLabel, { color: theme.textMuted }]}>HTTPS Endpoint URL</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border, color: theme.textPrimary }]}
                  placeholder="https://api.yourdomain.com/events/calls"
                  placeholderTextColor={theme.textMuted}
                  value={webhookUrl}
                  onChangeText={setWebhookUrl}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />

                <Text style={[styles.inputLabel, { color: theme.textMuted }]}>Bearer Token (Optional)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border, color: theme.textPrimary }]}
                  placeholder="Optional secret bearer token"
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
                      Test & Save Webhook
                    </Text>
                  )}
                </TouchableOpacity>

                {testResult && (
                  <View
                    style={[
                      styles.testResultBox,
                      {
                        backgroundColor: testResult.success
                          ? theme.mintBg
                          : theme.status.dangerBg,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.testResultTitle,
                        {
                          color: testResult.success
                            ? theme.mint
                            : theme.status.danger,
                        },
                      ]}>
                      {testResult.success ? '✓ Webhook Connected (HTTP 200)' : '✗ Webhook Ping Failed'}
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
                  Uninterrupted Background Operation
                </Text>
                <Text style={[styles.stepBody, { color: theme.textSecondary }]}>
                  Android battery savers may terminate background monitoring. Exempt ACN to keep monitoring active 24/7.
                </Text>

                <View
                  style={[
                    styles.batteryStatusBox,
                    {
                      backgroundColor: isBatteryOptimized
                        ? theme.mintBg
                        : theme.status.warningBg,
                    },
                  ]}>
                  <Feather
                    name={isBatteryOptimized ? 'shield' : 'alert-circle'}
                    size={18}
                    color={isBatteryOptimized ? theme.mint : theme.status.warning}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.batteryStatusTitle,
                        {
                          color: isBatteryOptimized
                            ? theme.mint
                            : theme.status.warning,
                        },
                      ]}>
                      {isBatteryOptimized ? 'Background Shield Active' : 'Battery Saver Restriction Active'}
                    </Text>
                    <Text style={[styles.batteryStatusSub, { color: theme.textSecondary }]}>
                      {isBatteryOptimized
                        ? 'ACN is exempted from battery restrictions and will reliably monitor all calls.'
                        : 'Tap below to exempt ACN from Android battery killing.'}
                    </Text>
                  </View>
                </View>

                {!isBatteryOptimized && (
                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: theme.primary }]}
                    onPress={onOpenBatterySettings}>
                    <Feather name="settings" size={13} color={theme.primaryForeground} />
                    <Text style={[styles.primaryBtnText, { color: theme.primaryForeground }]}>
                      Exempt from Battery Restrictions
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* STEP 4: ACTIVATE */}
            {currentStep === 4 && (
              <View style={[styles.stepCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.stepHeading, { color: theme.textPrimary }]}>
                  Ready for Live Monitoring
                </Text>
                <Text style={[styles.stepBody, { color: theme.textSecondary }]}>
                  ACN is fully configured. It runs reliably in the background without needing a PC connection.
                </Text>

                <View style={[styles.readySummary, { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle }]}>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Call Detection</Text>
                    <Text style={[styles.summaryVal, { color: theme.mint }]}>READY</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Offline Event Queue</Text>
                    <Text style={[styles.summaryVal, { color: theme.mint }]}>ACTIVE</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>Device Boot Auto-Start</Text>
                    <Text style={[styles.summaryVal, { color: theme.mint }]}>REGISTERED</Text>
                  </View>
                </View>

                <TouchableOpacity style={[styles.activateBtn, { backgroundColor: theme.mint }]} onPress={onFinishSetup}>
                  <Feather name="play" size={14} color="#08090C" />
                  <Text style={styles.activateBtnText}>Start Live Monitoring</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Step Navigation Buttons */}
            <View style={styles.navRow}>
              {currentStep > 1 && (
                <TouchableOpacity
                  style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  onPress={() => setCurrentStep((prev) => prev - 1)}>
                  <Feather name="arrow-left" size={13} color={theme.textSecondary} />
                  <Text style={[styles.backBtnText, { color: theme.textSecondary }]}>Back</Text>
                </TouchableOpacity>
              )}

              {currentStep < 4 && (
                <TouchableOpacity
                  style={[styles.nextBtn, { backgroundColor: theme.primary }, currentStep === 1 && { marginLeft: 'auto' }]}
                  onPress={() => setCurrentStep((prev) => prev + 1)}>
                  <Text style={[styles.nextBtnText, { color: theme.primaryForeground }]}>Next</Text>
                  <Feather name="arrow-right" size={13} color={theme.primaryForeground} />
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
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    maxHeight: '90%',
    paddingBottom: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  wizardTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  wizardSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  stepItem: {
    alignItems: 'center',
    gap: 4,
  },
  stepCircle: {
    width: 22,
    height: 22,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontSize: 10,
    fontWeight: '700',
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  scrollContent: {
    flexGrow: 0,
  },
  scrollInner: {
    padding: 16,
    gap: 14,
  },
  stepCard: {
    borderRadius: BrandTheme.radius.md,
    padding: 15,
    borderWidth: 1,
  },
  stepHeading: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  stepBody: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  permsChecklist: {
    gap: 10,
    marginBottom: 14,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  checkInfo: {
    flex: 1,
  },
  checkTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 1,
  },
  checkSub: {
    fontSize: 10.5,
    lineHeight: 14,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: BrandTheme.radius.md,
    marginTop: 4,
  },
  primaryBtnText: {
    fontWeight: '700',
    fontSize: 12.5,
  },
  btnDisabled: {
    opacity: 0.45,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 9,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
  },
  successBannerText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 4,
    marginTop: 4,
  },
  input: {
    borderRadius: BrandTheme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12.5,
    borderWidth: 1,
    marginBottom: 8,
  },
  testResultBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: BrandTheme.radius.md,
  },
  testResultTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  testResultMsg: {
    fontSize: 10.5,
  },
  batteryStatusBox: {
    flexDirection: 'row',
    gap: 10,
    padding: 11,
    borderRadius: BrandTheme.radius.md,
    marginBottom: 12,
  },
  batteryStatusTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 2,
  },
  batteryStatusSub: {
    fontSize: 11,
    lineHeight: 15,
  },
  readySummary: {
    borderRadius: BrandTheme.radius.md,
    padding: 11,
    gap: 7,
    marginBottom: 14,
    borderWidth: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 11,
  },
  summaryVal: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  activateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: BrandTheme.radius.md,
  },
  activateBtnText: {
    color: '#08090C',
    fontWeight: '800',
    fontSize: 13,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
  },
  backBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 13,
    borderRadius: BrandTheme.radius.md,
    marginLeft: 'auto',
  },
  nextBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
