import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type { WebhookConfig, WebhookTestResult } from 'acn-call-monitor';

interface WebhookConfigCardProps {
  config: WebhookConfig;
  onSave: (url: string, token: string | null) => Promise<boolean>;
  onTest: (url: string, token: string | null) => Promise<WebhookTestResult>;
}

export const WebhookConfigCard: React.FC<WebhookConfigCardProps> = ({
  config,
  onSave,
  onTest,
}) => {
  const [url, setUrl] = useState(config.webhookUrl || '');
  const [token, setToken] = useState(config.authToken || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<WebhookTestResult | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    setUrl(config.webhookUrl || '');
    setToken(config.authToken || '');
  }, [config.webhookUrl, config.authToken]);

  const isValidHttps = url.trim().toLowerCase().startsWith('https://');

  const handleSave = async () => {
    if (!isValidHttps) return;
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const ok = await onSave(url.trim(), token.trim() || null);
      if (ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleTest = async () => {
    if (!isValidHttps) return;
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await onTest(url.trim(), token.trim() || null);
      setTestResult(res);
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>WEBHOOK CONFIGURATION</Text>
        <Text style={[styles.statusTag, isValidHttps ? styles.statusOk : styles.statusPending]}>
          {isValidHttps ? 'CONFIGURED' : 'HTTPS REQUIRED'}
        </Text>
      </View>

      <Text style={styles.fieldLabel}>HTTPS Endpoint URL</Text>
      <TextInput
        style={[styles.input, !isValidHttps && url.length > 0 && styles.inputError]}
        placeholder="https://example.com/call-events"
        placeholderTextColor="#64748B"
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      {!isValidHttps && url.length > 0 && (
        <Text style={styles.errorHint}>Endpoint URL must start with https://</Text>
      )}

      <Text style={styles.fieldLabel}>Authentication Bearer Token (Optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. secret_token_xyz"
        placeholderTextColor="#64748B"
        value={token}
        onChangeText={setToken}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
      />

      <View style={styles.buttonsRow}>
        <TouchableOpacity
          style={[styles.button, styles.saveButton, (!isValidHttps || isSaving) && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={!isValidHttps || isSaving}>
          {isSaving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>{saveSuccess ? 'Saved ✓' : 'Save Config'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.testButton, (!isValidHttps || isTesting) && styles.buttonDisabled]}
          onPress={handleTest}
          disabled={!isValidHttps || isTesting}>
          {isTesting ? (
            <ActivityIndicator size="small" color="#3B82F6" />
          ) : (
            <Text style={styles.testButtonText}>Test Webhook</Text>
          )}
        </TouchableOpacity>
      </View>

      {testResult && (
        <View
          style={[
            styles.testResultBox,
            testResult.success ? styles.testResultSuccess : styles.testResultFailed,
          ]}>
          <Text
            style={[
              styles.testResultTitle,
              testResult.success ? styles.testTextSuccess : styles.testTextFailed,
            ]}>
            {testResult.success ? '✓ Webhook Test Passed' : '✗ Webhook Test Failed'}
          </Text>
          <Text style={styles.testResultMessage}>{testResult.message}</Text>
          {testResult.responseBody && (
            <Text style={styles.testResultBody} numberOfLines={2}>
              Response: {testResult.responseBody}
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#0F172A',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 1.2,
  },
  statusTag: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusOk: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    color: '#34D399',
  },
  statusPending: {
    backgroundColor: 'rgba(148, 163, 184, 0.15)',
    color: '#94A3B8',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 6,
    marginTop: 6,
  },
  input: {
    backgroundColor: '#1E293B',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#FFFFFF',
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#334155',
    marginBottom: 8,
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorHint: {
    color: '#EF4444',
    fontSize: 11,
    marginTop: -4,
    marginBottom: 8,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    backgroundColor: '#10B981',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  testButton: {
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  testButtonText: {
    color: '#60A5FA',
    fontWeight: '700',
    fontSize: 13,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  testResultBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  testResultSuccess: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: '#059669',
  },
  testResultFailed: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: '#DC2626',
  },
  testResultTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  testTextSuccess: {
    color: '#34D399',
  },
  testTextFailed: {
    color: '#F87171',
  },
  testResultMessage: {
    fontSize: 12,
    color: '#E2E8F0',
  },
  testResultBody: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
    fontFamily: 'monospace',
  },
});
