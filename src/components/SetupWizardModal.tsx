import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { PermissionsStatus, WebhookTestResult } from 'acn-call-monitor';

interface SetupWizardModalProps {
  visible: boolean;
  permissions: PermissionsStatus;
  isBatteryOptimized: boolean;
  initialWebhookUrl?: string | null;
  initialAuthToken?: string | null;
  onRequestPermissions: () => Promise<boolean>;
  onOpenBatterySettings: () => Promise<boolean>;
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
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<WebhookTestResult | null>(null);

  const allPermsGranted =
    permissions.readPhoneState && permissions.readCallLog && permissions.readPhoneNumbers;

  const handleTestAndSave = async () => {
    if (!webhookUrl.startsWith('https://')) return;
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await onTestWebhook(webhookUrl.trim(), authToken.trim() || null);
      setTestResult(res);
      if (res.success) {
        await onSaveWebhook(webhookUrl.trim(), authToken.trim() || null);
      }
    } finally {
      setIsTesting(false);
    }
  };

  const handleComplete = async () => {
    if (webhookUrl.startsWith('https://')) {
      await onSaveWebhook(webhookUrl.trim(), authToken.trim() || null);
    }
    onFinishSetup();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.stepIndicator}>STEP {currentStep} OF 4</Text>
          <TouchableOpacity onPress={onDismiss}>
            <Text style={styles.dismissText}>Close</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {currentStep === 1 && (
            <View style={styles.stepBox}>
              <Text style={styles.stepTitle}>Welcome to ACN</Text>
              <Text style={styles.stepSubtitle}>
                Android Cellular Network Call Event Dispatcher
              </Text>

              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>🎯 Core Purpose</Text>
                <Text style={styles.infoBody}>
                  ACN monitors cellular SIM calls natively and sends structured call events (caller phone number, direction, duration, timestamp, answered/missed/rejected status) to your configured HTTPS webhook.
                </Text>
              </View>

              <View style={[styles.infoCard, styles.privacyCard]}>
                <Text style={styles.privacyTitle}>🔒 Strict Privacy Doctrine</Text>
                <Text style={styles.privacyBody}>
                  • NO audio recording or processing{'\n'}
                  • NO microphone access requested{'\n'}
                  • NO RECORD_AUDIO permission{'\n'}
                  • NO contacts permission required
                </Text>
              </View>

              <TouchableOpacity style={styles.primaryButton} onPress={() => setCurrentStep(2)}>
                <Text style={styles.primaryButtonText}>Get Started →</Text>
              </TouchableOpacity>
            </View>
          )}

          {currentStep === 2 && (
            <View style={styles.stepBox}>
              <Text style={styles.stepTitle}>Android Permissions</Text>
              <Text style={styles.stepSubtitle}>
                Required for real-time SIM call state observation and caller ID extraction.
              </Text>

              <View style={styles.permsList}>
                <View style={styles.permItem}>
                  <Text style={styles.permIcon}>{permissions.readPhoneState ? '✅' : '⚪'}</Text>
                  <View style={styles.permDetails}>
                    <Text style={styles.permLabel}>Phone State</Text>
                    <Text style={styles.permDesc}>Observes incoming/outgoing call state transitions.</Text>
                  </View>
                </View>

                <View style={styles.permItem}>
                  <Text style={styles.permIcon}>{permissions.readCallLog ? '✅' : '⚪'}</Text>
                  <View style={styles.permDetails}>
                    <Text style={styles.permLabel}>Call Log</Text>
                    <Text style={styles.permDesc}>Reconciles exact duration, answered vs rejected status.</Text>
                  </View>
                </View>

                <View style={styles.permItem}>
                  <Text style={styles.permIcon}>{permissions.readPhoneNumbers ? '✅' : '⚪'}</Text>
                  <View style={styles.permDetails}>
                    <Text style={styles.permLabel}>Phone Numbers</Text>
                    <Text style={styles.permDesc}>Extracts caller and callee telephone numbers.</Text>
                  </View>
                </View>
              </View>

              {!allPermsGranted ? (
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={async () => {
                    await onRequestPermissions();
                  }}>
                  <Text style={styles.primaryButtonText}>Grant Permissions</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.successBanner}>
                  <Text style={styles.successText}>✓ All required permissions granted!</Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.secondaryButton, { marginTop: 12 }]}
                onPress={() => setCurrentStep(3)}>
                <Text style={styles.secondaryButtonText}>Next: Background Optimization →</Text>
              </TouchableOpacity>
            </View>
          )}

          {currentStep === 3 && (
            <View style={styles.stepBox}>
              <Text style={styles.stepTitle}>Background Resilience</Text>
              <Text style={styles.stepSubtitle}>
                Ensure ACN can capture calls when the screen is locked and app UI is closed.
              </Text>

              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>🔋 Battery Optimization Exemption</Text>
                <Text style={styles.infoBody}>
                  Many Android manufacturers kill background apps aggressively. Exempting ACN allows native receivers and SQLite retry workers to run smoothly.
                </Text>
                <Text style={[styles.statusText, isBatteryOptimized ? styles.statusOk : styles.statusWarning]}>
                  Status: {isBatteryOptimized ? 'Exempted (Recommended)' : 'Restricted by OS'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={onOpenBatterySettings}>
                <Text style={styles.secondaryButtonText}>Open Android Battery Settings</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.primaryButton, { marginTop: 16 }]}
                onPress={() => setCurrentStep(4)}>
                <Text style={styles.primaryButtonText}>Next: Webhook Setup →</Text>
              </TouchableOpacity>
            </View>
          )}

          {currentStep === 4 && (
            <View style={styles.stepBox}>
              <Text style={styles.stepTitle}>Webhook Setup</Text>
              <Text style={styles.stepSubtitle}>
                Configure the HTTPS destination endpoint where call events are sent.
              </Text>

              <Text style={styles.inputLabel}>Webhook URL (HTTPS Required)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="https://example.com/call-events"
                placeholderTextColor="#64748B"
                value={webhookUrl}
                onChangeText={setWebhookUrl}
                keyboardType="url"
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>Authorization Token (Optional)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Bearer secret_token"
                placeholderTextColor="#64748B"
                value={authToken}
                onChangeText={setAuthToken}
                secureTextEntry
                autoCapitalize="none"
              />

              <TouchableOpacity
                style={[
                  styles.testButton,
                  (!webhookUrl.startsWith('https://') || isTesting) && styles.buttonDisabled,
                ]}
                onPress={handleTestAndSave}
                disabled={!webhookUrl.startsWith('https://') || isTesting}>
                {isTesting ? (
                  <ActivityIndicator size="small" color="#38BDF8" />
                ) : (
                  <Text style={styles.testButtonText}>Test Webhook Endpoint</Text>
                )}
              </TouchableOpacity>

              {testResult && (
                <View
                  style={[
                    styles.resultBox,
                    testResult.success ? styles.resultSuccess : styles.resultFailed,
                  ]}>
                  <Text
                    style={[
                      styles.resultTitle,
                      testResult.success ? styles.resultTextSuccess : styles.resultTextFailed,
                    ]}>
                    {testResult.success ? '✓ Webhook Test Succeeded' : '✗ Webhook Failed'}
                  </Text>
                  <Text style={styles.resultMsg}>{testResult.message}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.primaryButton, { marginTop: 24 }]}
                onPress={handleComplete}>
                <Text style={styles.primaryButtonText}>Finish Setup & Enable Monitoring 🚀</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  stepIndicator: {
    fontSize: 12,
    fontWeight: '800',
    color: '#38BDF8',
    letterSpacing: 1.2,
  },
  dismissText: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '600',
  },
  scrollContent: {
    padding: 20,
  },
  stepBox: {
    gap: 12,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  stepSubtitle: {
    fontSize: 14,
    color: '#94A3B8',
    lineHeight: 20,
    marginBottom: 8,
  },
  infoCard: {
    backgroundColor: '#0F172A',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  infoBody: {
    fontSize: 13,
    color: '#94A3B8',
    lineHeight: 18,
  },
  privacyCard: {
    borderColor: '#059669',
    backgroundColor: 'rgba(5, 150, 105, 0.08)',
  },
  privacyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#34D399',
    marginBottom: 6,
  },
  privacyBody: {
    fontSize: 13,
    color: '#A7F3D0',
    lineHeight: 20,
  },
  primaryButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: '#1E293B',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  secondaryButtonText: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
  },
  permsList: {
    gap: 12,
    marginVertical: 8,
  },
  permItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#0F172A',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1E293B',
    gap: 12,
  },
  permIcon: {
    fontSize: 18,
  },
  permDetails: {
    flex: 1,
  },
  permLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 2,
  },
  permDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  successBanner: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  successText: {
    color: '#34D399',
    fontWeight: '700',
    fontSize: 13,
  },
  statusText: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '700',
  },
  statusOk: {
    color: '#34D399',
  },
  statusWarning: {
    color: '#FBBF24',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    marginTop: 8,
  },
  textInput: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  testButton: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#0284C7',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  testButtonText: {
    color: '#38BDF8',
    fontWeight: '700',
    fontSize: 13,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  resultBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 10,
  },
  resultSuccess: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: '#059669',
  },
  resultFailed: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#DC2626',
  },
  resultTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  resultTextSuccess: {
    color: '#34D399',
  },
  resultTextFailed: {
    color: '#F87171',
  },
  resultMsg: {
    fontSize: 12,
    color: '#CBD5E1',
  },
});
