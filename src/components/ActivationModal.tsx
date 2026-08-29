import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  BackHandler,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '@/context/ThemeContext';
import { CallMonitorService } from '@/services/callMonitorService';
import { ErrorSanitizer } from '@/services/errorSanitizer';

interface ActivationModalProps {
  visible: boolean;
  onActivated: () => void;
  canDismiss?: boolean;
  onDismiss?: () => void;
}

export const ActivationModal: React.FC<ActivationModalProps> = ({
  visible,
  onActivated,
  canDismiss = false,
  onDismiss,
}) => {
  const { theme } = useAppTheme();
  const [keyInput, setKeyInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleActivate = async () => {
    const trimmed = keyInput.trim().toUpperCase();
    if (!trimmed) {
      setErrorMessage('Please enter your activation key');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const result = await CallMonitorService.activateLicense(trimmed);
      if (result.success) {
        onActivated();
      } else {
        setErrorMessage(
          result.message
            ? ErrorSanitizer.sanitize(result.message)
            : 'Activation key was not recognized. Please check your key in the web portal.'
        );
      }
    } catch (e: any) {
      setErrorMessage(ErrorSanitizer.sanitize(e));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetFreeKey = () => {
    Linking.openURL('https://acn.nytkode.com/portal').catch(() => {});
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={() => {
        if (canDismiss) {
          onDismiss?.();
        } else {
          // Activation is mandatory on first setup. Pressing back exits the app.
          BackHandler.exitApp();
        }
      }}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {canDismiss && onDismiss && (
            <TouchableOpacity style={styles.closeBtn} onPress={onDismiss}>
              <Feather name="x" size={20} color={theme.textMuted} />
            </TouchableOpacity>
          )}

          {/* Header Icon */}
          <View style={styles.header}>
            <View
              style={[
                styles.iconGlow,
                { backgroundColor: theme.surfaceSubdued, borderColor: theme.borderSubtle },
              ]}
            >
              <Feather name="key" size={24} color={theme.primary} />
            </View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              Device Activation
            </Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              Enter your free activation key to enable telemetry
            </Text>
          </View>

          {/* Key Input */}
          <View style={styles.inputContainer}>
            <Text style={[styles.inputLabel, { color: theme.textMuted }]}>
              ACTIVATION KEY
            </Text>
            <View
              style={[
                styles.inputWrapper,
                { backgroundColor: theme.surfaceSubdued, borderColor: theme.border },
              ]}
            >
              <Feather name="lock" size={16} color={theme.textMuted} />
              <TextInput
                style={[styles.input, { color: theme.textPrimary }]}
                placeholder="ACN-XXXX-XXXX-XXXX"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="characters"
                autoCorrect={false}
                value={keyInput}
                onChangeText={(text) => {
                  setKeyInput(text.toUpperCase());
                  setErrorMessage(null);
                }}
              />
            </View>
          </View>

          {/* Error Message */}
          {errorMessage && (
            <View style={[styles.errorBanner, { backgroundColor: theme.status.dangerBg }]}>
              <Feather name="alert-circle" size={14} color={theme.status.danger} />
              <Text style={[styles.errorText, { color: theme.status.danger }]}>
                {errorMessage}
              </Text>
            </View>
          )}

          {/* Action Button */}
          <TouchableOpacity
            style={[
              styles.activateButton,
              { backgroundColor: theme.primary },
            ]}
            disabled={isLoading}
            onPress={handleActivate}
          >
            {isLoading ? (
              <ActivityIndicator color="#07090E" size="small" />
            ) : (
              <Text style={styles.activateButtonText}>Activate Device</Text>
            )}
          </TouchableOpacity>

          {/* Get Free Key Link */}
          <TouchableOpacity
            style={styles.linkButton}
            onPress={handleGetFreeKey}
          >
            <Text style={[styles.linkText, { color: theme.primary }]}>
              Don't have a key? Get Free Activation Key ↗
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 20,
  },
  closeBtn: {
    position: 'absolute',
    top: 18,
    right: 18,
    zIndex: 10,
    padding: 6,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconGlow: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 1,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
  },
  activateButton: {
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  activateButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#07090E',
  },
  linkButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
