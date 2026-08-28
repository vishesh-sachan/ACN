import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { BrandTheme } from '@/constants/theme';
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
  const [showToken, setShowToken] = useState(false);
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
        setTimeout(() => setSaveSuccess(false), 2500);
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
        <View style={styles.headerTitleRow}>
          <Feather name="globe" size={13} color={BrandTheme.colors.textMuted} />
          <Text style={styles.headerTitle}>WEBHOOK DESTINATION</Text>
        </View>
        <View
          style={[
            styles.statusTag,
            {
              backgroundColor: isValidHttps
                ? BrandTheme.colors.status.successBg
                : BrandTheme.colors.status.warningBg,
            },
          ]}>
          <Text
            style={[
              styles.statusTagText,
              {
                color: isValidHttps
                  ? BrandTheme.colors.status.success
                  : BrandTheme.colors.status.warning,
              },
            ]}>
            {isValidHttps ? 'HTTPS VALID' : 'HTTPS REQUIRED'}
          </Text>
        </View>
      </View>

      {/* URL Input */}
      <Text style={styles.fieldLabel}>ENDPOINT URL</Text>
      <View style={[styles.inputWrapper, !isValidHttps && url.length > 0 && styles.inputError]}>
        <TextInput
          style={styles.input}
          placeholder="https://api.yourdomain.com/events/calls"
          placeholderTextColor={BrandTheme.colors.textMuted}
          value={url}
          onChangeText={setUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        {isValidHttps && (
          <Feather name="check" size={14} color={BrandTheme.colors.status.success} style={styles.inputIcon} />
        )}
      </View>

      {/* Token Input with Visibility Toggle */}
      <Text style={styles.fieldLabel}>BEARER AUTH TOKEN (OPTIONAL)</Text>
      <View style={styles.inputWrapper}>
        <TextInput
          style={styles.input}
          placeholder="Optional secret bearer token"
          placeholderTextColor={BrandTheme.colors.textMuted}
          value={token}
          onChangeText={setToken}
          secureTextEntry={!showToken}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity
          style={styles.eyeBtn}
          onPress={() => setShowToken(!showToken)}>
          <Feather
            name={showToken ? 'eye-off' : 'eye'}
            size={14}
            color={BrandTheme.colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonsRow}>
        <TouchableOpacity
          style={[styles.button, styles.saveButton, (!isValidHttps || isSaving) && styles.buttonDisabled]}
          onPress={handleSave}
          disabled={!isValidHttps || isSaving}>
          {isSaving ? (
            <ActivityIndicator size="small" color={BrandTheme.colors.primaryForeground} />
          ) : (
            <Text style={styles.saveButtonText}>{saveSuccess ? 'Saved ✓' : 'Save Endpoint'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.testButton, (!isValidHttps || isTesting) && styles.buttonDisabled]}
          onPress={handleTest}
          disabled={!isValidHttps || isTesting}>
          {isTesting ? (
            <ActivityIndicator size="small" color={BrandTheme.colors.textPrimary} />
          ) : (
            <Text style={styles.testButtonText}>Ping Webhook</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Real-time Webhook Test Output */}
      {testResult && (
        <View
          style={[
            styles.testResultBox,
            {
              backgroundColor: testResult.success
                ? BrandTheme.colors.status.successBg
                : BrandTheme.colors.status.dangerBg,
              borderColor: testResult.success
                ? BrandTheme.colors.status.successBorder
                : BrandTheme.colors.status.dangerBorder,
            },
          ]}>
          <View style={styles.testResultHeader}>
            <Text
              style={[
                styles.testResultTitle,
                {
                  color: testResult.success
                    ? BrandTheme.colors.status.success
                    : BrandTheme.colors.status.danger,
                },
              ]}>
              {testResult.success ? '✓ Webhook Ping Succeeded' : '✗ Webhook Ping Failed'}
            </Text>
            {testResult.statusCode > 0 && (
              <Text
                style={[
                  styles.statusCodeBadge,
                  {
                    color: testResult.success
                      ? BrandTheme.colors.status.success
                      : BrandTheme.colors.status.danger,
                  },
                ]}>
                HTTP {testResult.statusCode}
              </Text>
            )}
          </View>
          <Text style={styles.testResultMessage}>{testResult.message}</Text>
          {testResult.responseBody && (
            <Text style={styles.testResultBody} numberOfLines={2}>
              Body: {testResult.responseBody}
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: BrandTheme.colors.surface,
    borderRadius: BrandTheme.radius.lg,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 10.5,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 0.8,
  },
  statusTag: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: BrandTheme.radius.full,
  },
  statusTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: BrandTheme.colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 5,
    marginTop: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
    borderColor: BrandTheme.colors.border,
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  inputError: {
    borderColor: BrandTheme.colors.status.danger,
  },
  input: {
    flex: 1,
    color: BrandTheme.colors.textPrimary,
    fontSize: 13,
    paddingVertical: 10,
  },
  inputIcon: {
    marginLeft: 6,
  },
  eyeBtn: {
    padding: 6,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  button: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: BrandTheme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButton: {
    backgroundColor: BrandTheme.colors.primary,
  },
  saveButtonText: {
    color: BrandTheme.colors.primaryForeground,
    fontWeight: '700',
    fontSize: 12.5,
  },
  testButton: {
    backgroundColor: BrandTheme.colors.surfaceSubdued,
    borderWidth: 1,
    borderColor: BrandTheme.colors.borderStrong,
  },
  testButtonText: {
    color: BrandTheme.colors.textPrimary,
    fontWeight: '600',
    fontSize: 12.5,
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  testResultBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
  },
  testResultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  testResultTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  statusCodeBadge: {
    fontSize: 10,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  testResultMessage: {
    fontSize: 11,
    color: BrandTheme.colors.textSecondary,
  },
  testResultBody: {
    fontSize: 10.5,
    color: BrandTheme.colors.textMuted,
    marginTop: 4,
    fontFamily: BrandTheme.typography.monoFont,
  },
});
