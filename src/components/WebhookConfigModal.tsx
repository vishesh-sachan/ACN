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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/context/ThemeContext';
import { BrandTheme } from '@/constants/theme';
import { CallMonitorService } from '@/services/callMonitorService';
import type { WebhookConfig, WebhookTestResult } from 'acn-call-monitor';

interface WebhookConfigModalProps {
  visible: boolean;
  currentConfig: WebhookConfig;
  onClose: () => void;
  onSaved: () => void;
}

type TabType = 'CONFIG' | 'DOCS';
type CodeLang = 'NODE' | 'NEXT' | 'FASTAPI' | 'FLASK' | 'PHP' | 'SCHEMA';

export const WebhookConfigModal: React.FC<WebhookConfigModalProps> = ({
  visible,
  currentConfig,
  onClose,
  onSaved,
}) => {
  const insets = useSafeAreaInsets();
  const { theme } = useAppTheme();

  const [activeTab, setActiveTab] = useState<TabType>('CONFIG');
  const [selectedLang, setSelectedLang] = useState<CodeLang>('NODE');
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [verifyResult, setVerifyResult] = useState<WebhookTestResult | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (visible) {
      setUrl(currentConfig.webhookUrl || '');
      setToken(currentConfig.authToken || '');
      setVerifyResult(null);
      setTestResult(null);
      setActiveTab('CONFIG');
    }
  }, [visible, currentConfig]);

  const isConfigured = Boolean(
    currentConfig.webhookUrl && currentConfig.webhookUrl.startsWith('https://')
  );

  const isValidUrl = url.trim().toLowerCase().startsWith('https://');

  const handleVerifyAndSave = async () => {
    if (!isValidUrl) return;

    setIsVerifying(true);
    setVerifyResult(null);
    setTestResult(null);

    // Generate unique random challenge string
    const randomHex = Math.random().toString(36).substring(2, 10);
    const challengeCode = `acn_challenge_${randomHex}`;

    try {
      const res = await CallMonitorService.verifyWebhookHandshake(
        url.trim(),
        token.trim() || null,
        challengeCode
      );

      setVerifyResult(res);

      if (res.success) {
        await CallMonitorService.saveWebhookConfig(url.trim(), token.trim() || null);
        onSaved();
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleSendTestPing = async () => {
    setIsSendingTest(true);
    setTestResult(null);
    try {
      await CallMonitorService.sendTestEvent();
      setTestResult('✓ Sample call event dispatched to webhook');
    } catch (e: any) {
      setTestResult(`✗ Dispatch error: ${e.message}`);
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleCopyCode = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const codeSnippets: Record<CodeLang, { title: string; code: string }> = {
    NODE: {
      title: 'Node.js (Express)',
      code: `const express = require('express');
const app = express();
app.use(express.json());

const VERIFY_TOKEN = '${token || 'your_secret_verify_token'}';

// 1. Meta-Style Handshake Verification (GET)
app.get('/webhook/calls', (req, res) => {
  const mode = req.query.acn_mode;
  const verifyToken = req.query.acn_verify_token;
  const challenge = req.query.acn_challenge;

  if (mode === 'subscribe' && verifyToken === VERIFY_TOKEN) {
    console.log('✓ ACN Webhook Verified Successfully');
    return res.status(200).send(challenge);
  }
  return res.status(403).send('Forbidden: Token Mismatch');
});

// 2. Real-Time Call Events (POST)
app.post('/webhook/calls', (req, res) => {
  const event = req.body;
  console.log(\`[\${event.eventType}] \${event.monitoredPhoneNumber} <- \${event.remotePhoneNumber} (\${event.durationSeconds}s)\`);
  
  // Return HTTP 200 quickly
  res.status(200).json({ received: true });
});

app.listen(3000, () => console.log('Server running on port 3000'));`,
    },
    NEXT: {
      title: 'Next.js App Router',
      code: `// app/api/webhook/calls/route.ts
import { NextRequest, NextResponse } from 'next/server';

const VERIFY_TOKEN = process.env.ACN_VERIFY_TOKEN || '${token || 'your_secret_verify_token'}';

// 1. Handshake Verification (GET)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('acn_mode');
  const verifyToken = searchParams.get('acn_verify_token');
  const challenge = searchParams.get('acn_challenge');

  if (mode === 'subscribe' && verifyToken === VERIFY_TOKEN && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return new NextResponse('Forbidden', { status: 403 });
}

// 2. Process Incoming Call Event (POST)
export async function POST(req: NextRequest) {
  const event = await req.json();
  console.log('ACN Call Event:', event);

  return NextResponse.json({ success: true });
}`,
    },
    FASTAPI: {
      title: 'Python (FastAPI)',
      code: `from fastapi import FastAPI, Query, HTTPException, Response, Request

app = FastAPI()
VERIFY_TOKEN = "${token || 'your_secret_verify_token'}"

# 1. Handshake Verification (GET)
@app.get("/webhook/calls")
def verify_webhook(
    acn_mode: str = Query(None),
    acn_verify_token: str = Query(None),
    acn_challenge: str = Query(None)
):
    if acn_mode == "subscribe" and acn_verify_token == VERIFY_TOKEN and acn_challenge:
        return Response(content=acn_challenge, media_type="text/plain")
    raise HTTPException(status_code=403, detail="Forbidden")

# 2. Receive Call Event (POST)
@app.post("/webhook/calls")
async def handle_call_event(request: Request):
    event = await request.json()
    print(f"Call {event.get('eventType')} on {event.get('monitoredPhoneNumber')} from {event.get('remotePhoneNumber')}")
    return {"status": "ok"}`,
    },
    FLASK: {
      title: 'Python (Flask)',
      code: `from flask import Flask, request, jsonify

app = Flask(__name__)
VERIFY_TOKEN = "${token || 'your_secret_verify_token'}"

# 1. Handshake Verification (GET)
@app.route("/webhook/calls", methods=["GET"])
def verify():
    mode = request.args.get("acn_mode")
    verify_token = request.args.get("acn_verify_token")
    challenge = request.args.get("acn_challenge")

    if mode == "subscribe" and verify_token == VERIFY_TOKEN:
        return challenge, 200
    return "Forbidden", 403

# 2. Call Events (POST)
@app.route("/webhook/calls", methods=["POST"])
def receive_call():
    event = request.get_json()
    print(f"Received call event: {event}")
    return jsonify({"received": True}), 200

if __name__ == "__main__":
    app.run(port=5000)`,
    },
    PHP: {
      title: 'PHP (Laravel)',
      code: `<?php
// routes/api.php
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Route;

$VERIFY_TOKEN = env('ACN_VERIFY_TOKEN', '${token || 'your_secret_verify_token'}');

// 1. Handshake Verification (GET)
Route::get('/webhook/calls', function (Request $request) use ($VERIFY_TOKEN) {
    $mode = $request->query('acn_mode');
    $token = $request->query('acn_verify_token');
    $challenge = $request->query('acn_challenge');

    if ($mode === 'subscribe' && $token === $VERIFY_TOKEN) {
        return response($challenge, 200)->header('Content-Type', 'text/plain');
    }
    return response('Forbidden', 403);
});

// 2. Call Event Handler (POST)
Route::post('/webhook/calls', function (Request $request) {
    $event = $request->json()->all();
    \\Log::info('ACN Call Event: ', $event);
    return response()->json(['success' => true]);
});`,
    },
    SCHEMA: {
      title: 'JSON Payload Schema',
      code: `{
  "eventId": "3c91d8a4-56b1-4f1e-9a2c-1234567890ab",
  "eventType": "incoming_answered", // incoming_answered | incoming_missed | incoming_rejected | outgoing_answered | outgoing_cancelled
  "direction": "inbound",           // inbound | outbound

  "remotePhoneNumber": "+919876543210",     // Customer / remote caller
  "phoneNumber": "+919876543210",           // Backward-compatible alias
  "monitoredPhoneNumber": "+919988776655", // Device SIM that answered/called

  "simSlot": 0,                            // 0 = SIM 1, 1 = SIM 2
  "simCarrier": "Airtel",                  // Carrier network name
  "simDisplayName": "SIM 1",               // SIM label

  "timestamp": "2026-08-28T09:45:00.000Z", // UTC ISO-8601
  "durationSeconds": 142,                  // Exact duration in seconds
  "source": "android"
}`,
    },
  };

  const languages: { key: CodeLang; label: string }[] = [
    { key: 'NODE', label: 'Node (Express)' },
    { key: 'NEXT', label: 'Next.js' },
    { key: 'FASTAPI', label: 'FastAPI' },
    { key: 'FLASK', label: 'Flask' },
    { key: 'PHP', label: 'Laravel' },
    { key: 'SCHEMA', label: 'Payload Schema' },
  ];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[
            styles.sheetContainer,
            {
              backgroundColor: theme.backgroundSubtle,
              borderColor: theme.borderStrong,
              paddingTop: 16,
              paddingBottom: Math.max(insets.bottom, 20),
            },
          ]}
          onPress={(e) => e.stopPropagation()}>
          {/* Header */}
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View>
              <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
                Webhook Destination
              </Text>
              <Text style={[styles.headerSubtitle, { color: theme.textMuted }]}>
                Real-Time Telemetry & Server Verification
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: theme.surfaceSubdued }]}
              onPress={onClose}>
              <Feather name="x" size={16} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Top Segmented Navigation Tabs */}
          <View style={[styles.tabBar, { backgroundColor: theme.surface, borderBottomColor: theme.borderSubtle }]}>
            <TouchableOpacity
              style={[
                styles.tabBtn,
                activeTab === 'CONFIG' && [styles.tabBtnActive, { backgroundColor: theme.surfaceSubdued }],
              ]}
              onPress={() => setActiveTab('CONFIG')}>
              <Feather
                name="sliders"
                size={13}
                color={activeTab === 'CONFIG' ? theme.textPrimary : theme.textMuted}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  { color: activeTab === 'CONFIG' ? theme.textPrimary : theme.textMuted },
                ]}>
                Configure & Handshake
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.tabBtn,
                activeTab === 'DOCS' && [styles.tabBtnActive, { backgroundColor: theme.surfaceSubdued }],
              ]}
              onPress={() => setActiveTab('DOCS')}>
              <Feather
                name="code"
                size={13}
                color={activeTab === 'DOCS' ? theme.textPrimary : theme.textMuted}
              />
              <Text
                style={[
                  styles.tabBtnText,
                  { color: activeTab === 'DOCS' ? theme.textPrimary : theme.textMuted },
                ]}>
                Developer Guide & Code
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollContent} contentContainerStyle={styles.scrollInner}>
            {/* TAB 1: CONFIGURATION & HANDSHAKE */}
            {activeTab === 'CONFIG' && (
              <>
                {/* Status Capsule */}
                <View
                  style={[
                    styles.statusCapsuleCard,
                    {
                      backgroundColor: isConfigured ? theme.mintBg : theme.surface,
                      borderColor: isConfigured ? theme.mintBorder : theme.border,
                    },
                  ]}>
                  <View style={styles.statusCapsuleHeader}>
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: isConfigured ? theme.mint : theme.status.warning },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusCapsuleTitle,
                        { color: isConfigured ? theme.mint : theme.textPrimary },
                      ]}>
                      {isConfigured ? 'Endpoint Verified & Active' : 'Webhook Not Configured'}
                    </Text>
                  </View>
                  <Text style={[styles.statusCapsuleDesc, { color: theme.textSecondary }]}>
                    {isConfigured
                      ? `Events stream automatically to ${currentConfig.webhookUrl}`
                      : 'Provide an HTTPS URL and complete the GET handshake to start receiving call events.'}
                  </Text>
                </View>

                {/* Form Inputs */}
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                    HTTPS ENDPOINT URL
                  </Text>
                  <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceSubdued }]}>
                    <TextInput
                      style={[styles.input, { color: theme.textPrimary }]}
                      placeholder="https://api.yourdomain.com/webhook/calls"
                      placeholderTextColor={theme.textMuted}
                      value={url}
                      onChangeText={setUrl}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                    />
                    {isValidUrl && <Feather name="check" size={14} color={theme.mint} />}
                  </View>

                  <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                    VERIFY TOKEN / SECRET (OPTIONAL)
                  </Text>
                  <View style={[styles.inputWrapper, { backgroundColor: theme.surfaceSubdued }]}>
                    <TextInput
                      style={[styles.input, { color: theme.textPrimary }]}
                      placeholder="Secret bearer verification token"
                      placeholderTextColor={theme.textMuted}
                      value={token}
                      onChangeText={setToken}
                      secureTextEntry={!showToken}
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                    <TouchableOpacity onPress={() => setShowToken(!showToken)}>
                      <Feather
                        name={showToken ? 'eye-off' : 'eye'}
                        size={14}
                        color={theme.textSecondary}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Verification Info Callout */}
                  <View style={[styles.handshakeInfo, { backgroundColor: theme.surfaceSubdued }]}>
                    <Feather name="shield" size={13} color={theme.textSecondary} />
                    <Text style={[styles.handshakeInfoText, { color: theme.textSecondary }]}>
                      ACN sends an HTTP GET request with a one-time challenge code. Your server must return the challenge code with HTTP 200.
                    </Text>
                  </View>

                  {/* Action Button */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    style={[
                      styles.primaryBtn,
                      { backgroundColor: theme.primary },
                      (!isValidUrl || isVerifying) && styles.btnDisabled,
                    ]}
                    onPress={handleVerifyAndSave}
                    disabled={!isValidUrl || isVerifying}>
                    {isVerifying ? (
                      <ActivityIndicator size="small" color={theme.primaryForeground} />
                    ) : (
                      <>
                        <Feather name="check-circle" size={14} color={theme.primaryForeground} />
                        <Text style={[styles.primaryBtnText, { color: theme.primaryForeground }]}>
                          Verify Handshake & Save
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  {/* Verification Result Feedback */}
                  {verifyResult && (
                    <View
                      style={[
                        styles.feedbackBox,
                        {
                          backgroundColor: verifyResult.success
                            ? theme.mintBg
                            : theme.status.dangerBg,
                          borderColor: verifyResult.success
                            ? theme.mintBorder
                            : theme.status.dangerBorder,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.feedbackTitle,
                          {
                            color: verifyResult.success
                              ? theme.mint
                              : theme.status.danger,
                          },
                        ]}>
                        {verifyResult.success
                          ? '✓ Handshake Verified Successfully'
                          : '✗ Verification Handshake Failed'}
                      </Text>
                      <Text style={[styles.feedbackMsg, { color: theme.textPrimary }]}>
                        {verifyResult.message}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Secondary Test Event Section */}
                {isConfigured && (
                  <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.cardSectionTitle, { color: theme.textMuted }]}>
                      LIVE POST DISPATCH TEST
                    </Text>
                    <Text style={[styles.infoExplanation, { color: theme.textSecondary }]}>
                      Sends a sample call event JSON payload via HTTP POST to verify your server's ingestion logic.
                    </Text>

                    <TouchableOpacity
                      activeOpacity={0.7}
                      style={[styles.outlineBtn, { backgroundColor: theme.surfaceSubdued, borderColor: theme.border }]}
                      onPress={handleSendTestPing}
                      disabled={isSendingTest}>
                      {isSendingTest ? (
                        <ActivityIndicator size="small" color={theme.textPrimary} />
                      ) : (
                        <>
                          <Feather name="send" size={13} color={theme.textPrimary} />
                          <Text style={[styles.outlineBtnText, { color: theme.textPrimary }]}>
                            Send Sample Call Event
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>

                    {testResult && (
                      <Text style={[styles.testResultMsg, { color: theme.mint }]}>
                        {testResult}
                      </Text>
                    )}
                  </View>
                )}
              </>
            )}

            {/* TAB 2: DEVELOPER DOCUMENTATION & EXAMPLES */}
            {activeTab === 'DOCS' && (
              <View style={styles.docsContainer}>
                {/* Explanation */}
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <Text style={[styles.docHeading, { color: theme.textPrimary }]}>
                    How to Handle ACN Webhooks
                  </Text>
                  <Text style={[styles.docBody, { color: theme.textSecondary }]}>
                    ACN uses a two-phase webhook lifecycle:
                  </Text>

                  <View style={styles.docSteps}>
                    <View style={styles.docStepRow}>
                      <View style={[styles.stepNumBubble, { backgroundColor: theme.surfaceSubdued }]}>
                        <Text style={[styles.stepNumText, { color: theme.textPrimary }]}>1</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>
                          Verification Handshake (HTTP GET)
                        </Text>
                        <Text style={[styles.stepDesc, { color: theme.textMuted }]}>
                          Query params: <Text style={styles.monoInline}>acn_mode=subscribe</Text>,{' '}
                          <Text style={styles.monoInline}>acn_challenge=...</Text>,{' '}
                          <Text style={styles.monoInline}>acn_verify_token=...</Text>. Respond with HTTP 200 and the plain challenge string.
                        </Text>
                      </View>
                    </View>

                    <View style={styles.docStepRow}>
                      <View style={[styles.stepNumBubble, { backgroundColor: theme.surfaceSubdued }]}>
                        <Text style={[styles.stepNumText, { color: theme.textPrimary }]}>2</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.stepTitle, { color: theme.textPrimary }]}>
                          Live Call Ingestion (HTTP POST)
                        </Text>
                        <Text style={[styles.stepDesc, { color: theme.textMuted }]}>
                          Receive JSON payload containing <Text style={styles.monoInline}>monitoredPhoneNumber</Text>, <Text style={styles.monoInline}>remotePhoneNumber</Text>, <Text style={styles.monoInline}>simSlot</Text>, and <Text style={styles.monoInline}>durationSeconds</Text>.
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Language Picker */}
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.langScroll}>
                  {languages.map((lang) => {
                    const isSelected = selectedLang === lang.key;
                    return (
                      <TouchableOpacity
                        key={lang.key}
                        style={[
                          styles.langChip,
                          {
                            backgroundColor: isSelected ? theme.surfaceActive : theme.surface,
                            borderColor: isSelected ? theme.mint : theme.border,
                          },
                        ]}
                        onPress={() => setSelectedLang(lang.key)}>
                        <Text
                          style={[
                            styles.langChipText,
                            { color: isSelected ? theme.textPrimary : theme.textMuted },
                          ]}>
                          {lang.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                {/* Code Block */}
                <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <View style={styles.codeHeader}>
                    <Text style={[styles.codeTitle, { color: theme.textMuted }]}>
                      {codeSnippets[selectedLang].title}
                    </Text>
                    <TouchableOpacity
                      style={[styles.copyBtn, { backgroundColor: theme.surfaceSubdued }]}
                      onPress={handleCopyCode}>
                      <Feather
                        name={copied ? 'check' : 'copy'}
                        size={12}
                        color={copied ? theme.mint : theme.textSecondary}
                      />
                      <Text
                        style={[
                          styles.copyBtnText,
                          { color: copied ? theme.mint : theme.textSecondary },
                        ]}>
                        {copied ? 'Copied' : 'Copy'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={[styles.codeContainer, { backgroundColor: theme.background }]}>
                    <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                      <Text style={[styles.codeText, { color: theme.mint }]}>
                        {codeSnippets[selectedLang].code}
                      </Text>
                    </ScrollView>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    borderTopLeftRadius: BrandTheme.radius.xl,
    borderTopRightRadius: BrandTheme.radius.xl,
    borderWidth: 1,
    maxHeight: '92%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 11.5,
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    padding: 6,
    borderBottomWidth: 1,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: BrandTheme.radius.md,
  },
  tabBtnActive: {
    elevation: 1,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    flexGrow: 0,
  },
  scrollInner: {
    padding: 16,
    gap: 14,
  },
  statusCapsuleCard: {
    padding: 14,
    borderRadius: BrandTheme.radius.lg,
    borderWidth: 1,
  },
  statusCapsuleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 4,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: BrandTheme.radius.full,
  },
  statusCapsuleTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  statusCapsuleDesc: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  card: {
    borderRadius: BrandTheme.radius.lg,
    padding: 14,
    borderWidth: 1,
  },
  cardSectionTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  fieldLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 4,
    marginTop: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BrandTheme.radius.md,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  input: {
    flex: 1,
    fontSize: 12.5,
    paddingVertical: 9,
  },
  handshakeInfo: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    borderRadius: BrandTheme.radius.md,
    marginBottom: 12,
  },
  handshakeInfoText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 15,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: BrandTheme.radius.full,
  },
  primaryBtnText: {
    fontWeight: '800',
    fontSize: 13,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
    marginTop: 8,
  },
  outlineBtnText: {
    fontWeight: '700',
    fontSize: 12,
  },
  feedbackBox: {
    marginTop: 12,
    padding: 12,
    borderRadius: BrandTheme.radius.md,
    borderWidth: 1,
  },
  feedbackTitle: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 3,
  },
  feedbackMsg: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  infoExplanation: {
    fontSize: 11,
    lineHeight: 16,
  },
  testResultMsg: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  docsContainer: {
    gap: 12,
  },
  docHeading: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  docBody: {
    fontSize: 11.5,
    lineHeight: 16,
    marginBottom: 10,
  },
  docSteps: {
    gap: 10,
  },
  docStepRow: {
    flexDirection: 'row',
    gap: 10,
  },
  stepNumBubble: {
    width: 22,
    height: 22,
    borderRadius: BrandTheme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontSize: 11,
    fontWeight: '800',
  },
  stepTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 1,
  },
  stepDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  monoInline: {
    fontFamily: BrandTheme.typography.monoFont,
  },
  langScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BrandTheme.radius.full,
    borderWidth: 1,
  },
  langChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  codeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  codeTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: BrandTheme.radius.xs,
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  codeContainer: {
    borderRadius: BrandTheme.radius.md,
    padding: 12,
  },
  codeText: {
    fontFamily: BrandTheme.typography.monoFont,
    fontSize: 11,
    lineHeight: 16,
  },
});
